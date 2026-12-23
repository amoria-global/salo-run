import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { process.env.BACKEND_API_URL = 'https://backend.example.test'; });
import { GET } from './[...path]/route';

afterEach(() => vi.unstubAllGlobals());

const get = (path: string[]) => GET(new NextRequest(`https://dashboard.connekyt.com/api/proxy/${path.join('/')}`), { params: Promise.resolve({ path }) } as never);
const image = (cache?: string) => new Response(new Uint8Array([1]), { headers: { 'content-type': 'image/jpeg', ...(cache ? { 'cache-control': cache } : {}) } });

describe('the media proxy', () => {
  it('keeps a private picture private, a public one public, and guesses nothing', async () => {
    const answer = vi.fn();
    vi.stubGlobal('fetch', answer);
    answer.mockResolvedValueOnce(image('max-age=604800, private'));
    expect((await get(['uploads', 'chat', 'attachments', 'a.jpg'])).headers.get('cache-control')).toBe('max-age=604800, private');
    answer.mockResolvedValueOnce(image('max-age=604800, public'));
    expect((await get(['uploads', 'gallery', 'thumbs', 'a.jpg'])).headers.get('cache-control')).toBe('max-age=604800, public');
    answer.mockResolvedValueOnce(image());
    expect((await get(['uploads', 'chat', 'attachments', 'a.jpg'])).headers.get('cache-control')).toContain('private');
  });

  it('refuses to climb out of its folders, encoded or not', async () => {
    const answer = vi.fn();
    vi.stubGlobal('fetch', answer);
    for (const p of [['uploads', '..', 'x'], ['uploads', '%2e%2e', 'x'], ['uploads', '%zz']]) expect((await get(p)).status).toBe(403);
    expect(answer).not.toHaveBeenCalled();
  });
});
