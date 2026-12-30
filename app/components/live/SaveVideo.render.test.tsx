// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Wish } from '@/lib/live/types';
import { Naming } from '@/lib/wishes/Say';
import { saveVideo } from '@/lib/wishes/saveVideo';
import { ModerationQueue } from './ModerationQueue';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const video = { id: 'w1', type: 'video', authorName: 'Grâce Uwase', message: '', videoUrl: 'https://v/1.mp4', visibility: 'private', status: 'pending' } as unknown as Wish;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); });
const queue = (category: string, onSave?: (w: Wish) => Promise<void>) => act(async () => root.render(<Naming event={{ title: 'A day', category }}><ModerationQueue state="ready" wishes={[video]} onApprove={() => {}} onHide={() => {}} onRetry={() => {}} onPlay={() => {}} onSave={onSave} /></Naming>));
const button = (t: string) => [...host.querySelectorAll('button')].find((b) => b.textContent?.includes(t));

describe('the host keeps a video', () => {
  it('with one press, also a private one, and hears why when it does not work', async () => {
    const save = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('This video is not ready to download yet.'));
    await queue('Wedding', save);
    await act(async () => button('Download')!.click());
    expect(save).toHaveBeenCalledWith(video);
    await act(async () => button('Download')!.click());
    expect(host.querySelector('[role=alert]')?.textContent).toContain('not ready');
  });
  it('speaks of wishes at a wedding and of moments elsewhere', async () => {
    await queue('Wedding'); expect(host.querySelector('h3')?.textContent).toBe('Wishes'); expect(host.textContent).toContain('Video wish');
    await queue('Concert'); expect(host.querySelector('h3')?.textContent).toBe('Moments'); expect(host.textContent).toContain('Video moment'); expect(host.textContent).not.toMatch(/wish/i);
  });
  it('takes the file from the server under the name of the sender', async () => {
    const f = vi.fn(async () => new Response(new Blob(['x'], { type: 'video/mp4' }))); let name = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { name = this.download; });
    URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
    await saveVideo('e1', video, f as never);
    expect((f.mock.calls as unknown as string[][])[0][0]).toMatch(/\/api\/remote\/photographer\/events\/e1\/videos\/w1\/download$/); expect(name).toBe('grace-uwase.mp4');
    await expect(saveVideo('e1', video, (async () => new Response('{"message":"Only the host can download the videos of this event"}', { status: 403 })) as never)).rejects.toThrow('Only the host');
  });
});
