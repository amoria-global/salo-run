import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WishVideoDialog } from './WishesFeed';
import type { Wish } from '@/lib/live/types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const wish: Wish = { id: 'w1', type: 'video', authorName: 'Aline', message: '', videoUrl: 'https://backend.test/uploads/wish/videos/e1-abc.mp4', visibility: 'public', status: 'approved', mine: false };
let root: Root;
let host: HTMLDivElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('WishVideoDialog', () => {
  it('plays the wish inline with controls and shows a skeleton until it has loaded', async () => {
    await act(async () => root.render(<WishVideoDialog wish={wish} onClose={() => undefined} />));
    const v = host.querySelector('video') as HTMLVideoElement;
    expect(v.getAttribute('src')).toBe(wish.videoUrl);
    expect(v.controls).toBe(true);
    expect(v.hasAttribute('playsinline')).toBe(true);
    expect(host.querySelector('.lv-skel')).toBeTruthy();
    await act(async () => { v.dispatchEvent(new Event('loadeddata')); });
    expect(host.querySelector('.lv-skel')).toBeNull();
  });

  it('says so, with a way to open it, when the browser cannot play the file', async () => {
    await act(async () => root.render(<WishVideoDialog wish={wish} onClose={() => undefined} />));
    await act(async () => { host.querySelector('video')!.dispatchEvent(new Event('error')); });
    expect(host.querySelector('video')).toBeNull();
    expect(host.textContent).toContain('This video can’t be played here.');
    const link = host.querySelector('a') as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe(wish.videoUrl);
  });

  it('renders nothing for a wish without a video', async () => {
    await act(async () => root.render(<WishVideoDialog wish={{ ...wish, videoUrl: undefined }} onClose={() => undefined} />));
    expect(host.textContent).toBe('');
  });

  it('says the video is still being prepared when it failed to play while Cloudflare converts it', async () => {
    await act(async () => root.render(<WishVideoDialog wish={{ ...wish, videoStatus: 'PROCESSING' }} onClose={() => undefined} />));
    await act(async () => { host.querySelector('video')!.dispatchEvent(new Event('error')); });
    expect(host.textContent).toContain('still being prepared');
  });
});
