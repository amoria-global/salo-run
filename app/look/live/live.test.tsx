// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientStreamsController } from '@/app/components/streams/useClientStreams';
import Past from './Past';

vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/context/CurrencyContext', () => ({ useCurrency: () => ({}) }));

let at: HTMLDivElement, root: Root;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; at = document.body.appendChild(document.createElement('div')); root = createRoot(at); });
afterEach(() => { act(() => root.unmount()); at.remove(); });
const stream = { id: 's', eventId: 'e', streamTitle: 'the wedding', eventTitle: 'the wedding', eventType: 'Wedding', totalViewers: 3, totalMessages: 0, totalVideoMessages: 0, messages: [], videoMessages: [], streamDate: '2026-12-01' };
const show = (more: object) => act(() => root.render(<Past ctl={{ streams: [], filteredStreams: [], streamsLoaded: true, streamsError: false, searchQuery: '', filterType: 'all', getUnviewedVideoCount: () => 0, ...more } as unknown as ClientStreamsController} />));

describe('streams that are over', () => {
  it('says that they could not be loaded, and not that there are none', () => {
    show({ streamsError: true }); expect(document.body.textContent).toMatch(/could not be loaded/);
    show({}); expect(document.body.textContent).toMatch(/Nothing has been live/);
  });
  it('says what a delete takes away before it is done, and that it failed when it did', () => {
    const gone = vi.fn(); show({ streams: [stream], filteredStreams: [stream], deleteTarget: stream, handleDeleteStream: gone });
    const box = document.querySelector('[role="dialog"]')!; expect(box.textContent).toMatch(/Every message and every video .* The Wedding .* cannot be undone/); expect(gone).not.toHaveBeenCalled();
    act(() => { [...box.querySelectorAll('button')].find((b) => /Delete it all/.test(b.textContent!))!.click(); }); expect(gone).toHaveBeenCalledTimes(1);
    show({ streams: [stream], filteredStreams: [stream], deleteTarget: stream, deleteFailed: true }); expect(document.querySelector('[role="dialog"] [role="alert"]')?.textContent).toMatch(/still there/);
  });
});
