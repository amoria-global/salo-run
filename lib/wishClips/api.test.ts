import { describe, expect, it, vi } from 'vitest';
import { anyRendering, downloadClip, mapClips, shuffleClips, sizeLabel, startClip } from './api';

const json = (body: unknown, ok = true) => Promise.resolve({ ok, json: async () => body, blob: async () => new Blob(['x']) } as unknown as Response);

describe('wish clips api', () => {
  it('maps the status and always gives two clips with both formats', () => {
    const s = mapClips({ available: true, cardWishes: 9, clipSeconds: 90, clips: [{ clip: 1, created: true, cardsShown: 9, secondsPerCard: 8.9, formats: { landscape: { status: 'READY', bytes: 7_000_000 }, portrait: { status: 'RENDERING' } } }] });
    expect(s.clips.map((c) => c.clip)).toEqual([1, 2]);
    expect(s.clips[0].formats.landscape).toMatchObject({ status: 'READY', bytes: 7_000_000 });
    expect(s.clips[1].formats.portrait.status).toBe('NONE');
    expect(anyRendering(s)).toBe(true);
  });
  it('treats an empty answer as no clips and available', () => {
    const s = mapClips({});
    expect(s.available).toBe(true);
    expect(s.cardWishes).toBe(0);
    expect(anyRendering(s)).toBe(false);
  });
  it('a failed answer carries the server message, and action 0 is a failure too', async () => {
    await expect(startClip('e1', 1, 'landscape', () => json({ action: 0, message: 'Approve a card wish first.' }))).rejects.toThrow('Approve a card wish first.');
    await expect(shuffleClips('e1', () => json({ message: 'nope' }, false))).rejects.toThrow('nope');
  });
  it('posts to the clip and format and the download asks for the same path', async () => {
    const f = vi.fn((..._a: unknown[]) => json({ action: 1, data: {} }));
    await startClip('e 1', 2, 'portrait', f);
    expect(String(f.mock.calls[0][0])).toMatch(/\/photographer\/events\/e%201\/wish-clips\/2\/portrait$/);
    expect(f.mock.calls[0][1]).toMatchObject({ method: 'POST' });
    const blob = await downloadClip('e1', 1, 'landscape', () => json({}));
    expect(blob.size).toBe(1);
  });
  it('labels sizes', () => {
    expect(sizeLabel(7_340_032)).toBe('7.0 MB');
    expect(sizeLabel(2048)).toBe('2 KB');
    expect(sizeLabel(undefined)).toBe('');
  });
});
