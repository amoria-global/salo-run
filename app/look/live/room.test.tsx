// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const publish = vi.fn(async () => {}), stopped = vi.fn(async () => {});
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/components/StreamGiftOverlay', () => ({ default: () => null }));
vi.mock('@/lib/whip-client', () => ({ WHIPClient: class { publish = publish; stop = stopped; swap = vi.fn(); }, WHEPPlayer: class { play = async () => { throw new Error('nothing yet'); }; stop = async () => {}; } }));
import Room from './Room';
import { whyNot } from './useCamera';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
const track = (kind: string) => ({ kind, enabled: true, stop: vi.fn(), getSettings: () => ({}), addEventListener: () => {} });
const tracks = [track('video'), track('audio')], stream = { getTracks: () => tracks, getAudioTracks: () => [tracks[1]], getVideoTracks: () => [tracks[0]] };
const p = { eventTitle: 'kigali jazz', eventId: 'e1', wishes: null, waiting: 0, invite: null, connectionStatus: 'disconnected' as const, viewerCount: 0, onClose: vi.fn(), onStartStream: vi.fn(), onResumeStream: vi.fn(async () => {}), onPauseStream: vi.fn(), onEndStream: vi.fn(), onResetStream: vi.fn(), onPublishAgain: vi.fn(), onChat: vi.fn() };
type P = React.ComponentProps<typeof Room>;
const draw = async (more: Partial<P> = {}) => { await act(async () => { root.render(<Room {...p} {...more} />); }); };
const button = (t: string) => [...document.querySelectorAll('button')].find((b) => b.textContent === t || b.getAttribute('aria-label') === t);
const press = async (t: string) => { await act(async () => { button(t)!.click(); }); };
const text = () => document.body.textContent!;
beforeEach(() => { Object.defineProperty(HTMLMediaElement.prototype, 'srcObject', { configurable: true, writable: true, value: null }); Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn(async () => stream), enumerateDevices: async () => [] } }); root = createRoot(document.body.appendChild(document.createElement('div'))); });
afterEach(async () => { await act(async () => root.unmount()); document.body.innerHTML = ''; vi.useRealTimers(); vi.clearAllMocks(); });

it('sends nothing before the person goes on air: the server takes an arriving picture for being live', async () => {
  vi.useFakeTimers(); await draw(); expect(button('Go live')).toBeUndefined(); await press('Turn on the camera'); expect(p.onStartStream).toHaveBeenCalledOnce(); expect(button('Connecting')!.disabled).toBe(true);
  await draw({ whipUrl: 'https://x/whip' }); expect(button('Go live')!.disabled).toBe(false); expect(publish).not.toHaveBeenCalled(); expect(text()).toContain('Ready to go');
  await press('Go live'); await press('Not yet'); await act(async () => { vi.advanceTimersByTime(9000); }); expect(publish).not.toHaveBeenCalled(); expect(p.onResumeStream).not.toHaveBeenCalled();
  await press('Go live'); for (const _ of [1, 2, 3]) await act(async () => { vi.advanceTimersByTime(1000); }); expect(publish).toHaveBeenCalledOnce(); expect(p.onResumeStream).toHaveBeenCalledOnce();
});
it('tells those who asked for it even when the server was faster, and only once', async () => {
  vi.useFakeTimers(); let arrive = () => {}; publish.mockImplementationOnce(() => new Promise<void>((r) => { arrive = r; })); await draw({ whipUrl: 'https://x/whip' }); await press('Turn on the camera'); await press('Go live'); for (const _ of [1, 2, 3]) await act(async () => { vi.advanceTimersByTime(1000); });
  await draw({ whipUrl: 'https://x/whip', connectionStatus: 'connected' }); expect(p.onResumeStream).not.toHaveBeenCalled(); await act(async () => { arrive(); }); expect(p.onResumeStream).toHaveBeenCalledOnce(); await draw({ whipUrl: 'https://x/whip', connectionStatus: 'connected', viewerCount: 9 }); expect(p.onResumeStream).toHaveBeenCalledOnce();
});
it('stops sending when the server refuses', async () => {
  vi.useFakeTimers(); await draw({ whipUrl: 'https://x/whip' }); await press('Turn on the camera'); await press('Go live'); for (const _ of [1, 2, 3]) await act(async () => { vi.advanceTimersByTime(1000); });
  await draw({ whipUrl: 'https://x/whip', error: 'Your identity has to be checked first' }); expect(stopped).toHaveBeenCalled(); expect(text()).toContain('Your identity has to be checked first'); expect(button('Go live')).toBeDefined();
});
it('asks before the room is left in the middle of a stream, and before it ends', async () => {
  await draw({ whipUrl: 'https://x/whip' }); await press('Turn on the camera'); await draw({ whipUrl: 'https://x/whip', connectionStatus: 'connected', viewerCount: 3 }); expect(text()).toContain('3 people are watching');
  await press('Leave the room'); expect(p.onClose).not.toHaveBeenCalled(); expect(text()).toContain('Leave while you are live?'); await press('Cancel');
  await press('End the stream'); expect(p.onEndStream).not.toHaveBeenCalled(); await press('End it now'); expect(p.onEndStream).toHaveBeenCalledOnce(); expect(tracks[0].stop).toHaveBeenCalled();
});
it('says that nothing is lost when the server stopped it, and shows it to people again', async () => { await draw({ whipUrl: 'https://x/whip', connectionStatus: 'stopped', isPublished: false }); expect(text()).toContain('Nothing is lost'); await press('Show it to people again'); expect(p.onPublishAgain).toHaveBeenCalledOnce(); });
it('gives a studio program its address, hidden until it is wanted', async () => {
  await draw({ whipUrl: 'https://x/whip/secret' }); await act(async () => { [...document.querySelectorAll('label')].find((l) => l.textContent!.startsWith('A studio program'))!.querySelector('input')!.click(); });
  const line = document.querySelector<HTMLInputElement>('.rm-studio input')!; expect(line.type).toBe('password'); await press('Show it'); expect(line.type).toBe('text'); expect(line.value).toBe('https://x/whip/secret');
});
it('lets a studio program tell everybody, but not for a stream that was on before the room was opened', async () => {
  const studio = async () => { await act(async () => { [...document.querySelectorAll('label')].find((l) => l.textContent!.startsWith('A studio program'))!.querySelector('input')!.click(); }); };
  await draw({ whipUrl: 'https://x/whip' }); await studio(); await draw({ whipUrl: 'https://x/whip', connectionStatus: 'connected' }); await press('Tell everybody'); expect(p.onResumeStream).toHaveBeenCalledOnce(); expect(button('Tell everybody')).toBeUndefined();
});
it('explains a camera that does not open in words a person can act on', () => { expect(whyNot({ name: 'NotAllowedError' })).toBe('denied'); expect(whyNot({ name: 'NotReadableError' })).toBe('taken'); expect(whyNot({ name: 'NotFoundError' })).toBe('missing'); expect(whyNot(null)).toBe('broken'); });
it('shows the refusal of the server', async () => { await draw({ error: 'You are not allowed to stream this event' }); expect(document.querySelector('[role=alert]')!.textContent).toContain('You are not allowed'); });
