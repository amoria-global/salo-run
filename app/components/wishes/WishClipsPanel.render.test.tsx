import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WishClipsPanel } from './WishClipsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const json = (body: unknown, ok = true) => Promise.resolve({ ok, json: async () => body, blob: async () => new Blob(['mp4']) } as unknown as Response);
const fmt = (status: string, bytes?: number) => ({ status, ...(bytes ? { bytes } : {}) });
const status = (over: Record<string, unknown> = {}) => ({
  action: 1,
  data: {
    available: true, cardWishes: 12, clipSeconds: 90,
    clips: [
      { clip: 1, created: true, cardsShown: 12, formats: { landscape: fmt('READY', 7_000_000), portrait: fmt('NONE') } },
      { clip: 2, created: true, cardsShown: 12, formats: { landscape: fmt('NONE'), portrait: fmt('FAILED') } },
    ],
    ...over,
  },
});

let root: Root;
let host: HTMLDivElement;
const fetcher = vi.fn();
beforeEach(() => { fetcher.mockReset(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const mount = async () => {
  await act(async () => root.render(<WishClipsPanel eventId="e1" title="Ben & Raya" fetcher={fetcher} />));
  await act(async () => { await Promise.resolve(); });
};
const button = (label: string) => host.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement | null;

describe('WishClipsPanel', () => {
  it('shows both clips with a download where a format is ready and a create or retry where it is not', async () => {
    fetcher.mockImplementation(() => json(status()));
    await mount();
    expect(host.textContent).toContain('Clip 1');
    expect(host.textContent).toContain('Clip 2');
    expect(host.textContent).toContain('90 seconds');
    expect(button('Download landscape clip')).not.toBeNull();
    expect(button('Create portrait clip')).not.toBeNull();
    expect(button('Try again portrait clip')).not.toBeNull();
    expect(host.textContent).toContain('Pick new random cards');
  });

  it('asks the server to make the clip when Create is pressed', async () => {
    fetcher.mockImplementation((url: string, init?: RequestInit) => json(init?.method === 'POST' ? status({ clips: [
      { clip: 1, created: true, cardsShown: 12, formats: { landscape: fmt('NONE'), portrait: fmt('RENDERING') } },
      { clip: 2, created: true, cardsShown: 12, formats: { landscape: fmt('NONE'), portrait: fmt('NONE') } },
    ] }) : status({ clips: [] })));
    await mount();
    await act(async () => { button('Create portrait clip')!.click(); });
    await act(async () => { await Promise.resolve(); });
    expect(fetcher.mock.calls.some((c) => String(c[0]).endsWith('/wish-clips/1/portrait') && c[1]?.method === 'POST')).toBe(true);
    expect(host.textContent).toContain('Creating');
  });

  it('says to approve card wishes when there are none, and hides the clips', async () => {
    fetcher.mockImplementation(() => json(status({ cardWishes: 0, clips: [] })));
    await mount();
    expect(host.textContent).toContain('No card wishes yet');
    expect(host.textContent).not.toContain('Clip 1');
  });

  it('says clips are unavailable when the server cannot make them', async () => {
    fetcher.mockImplementation(() => json(status({ available: false })));
    await mount();
    expect(host.textContent).toContain('not available right now');
  });

  it('offers a retry when the clips cannot be loaded', async () => {
    fetcher.mockImplementation(() => json({ action: 0, message: 'no' }, false));
    await mount();
    expect(host.textContent).toContain('Could not load the clips');
    expect(host.textContent).toContain('Try again');
  });

  it('explains that few wishes repeat and slow down', async () => {
    fetcher.mockImplementation(() => json(status({ cardWishes: 3 })));
    await mount();
    expect(host.textContent).toContain('the cards repeat and stay longer');
  });
});
