import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const { net } = vi.hoisted(() => ({ net: vi.fn() }));
vi.mock('@/app/providers/AuthProvider', () => ({ dashboardAuthFetch: net }));
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/lib/api', () => ({ getApiUrl: () => 'https://api.test' }));
vi.mock('@/lib/urls', () => ({ getEventQrLink: (id: string) => `https://connekyt.com/user/events/view-event?id=${id}&src=qr` }));

import EventQrWizard from './EventQrWizard';
import { QR_WORDS } from './qr/words';
import { forgetLook } from '@/lib/qr/look';
import { onWhite, readable } from '@/lib/qr/design';

/** The QR window: everybody who sees the event may share its code, only its host may dress it, and nothing of a look can be saved half. */
const PLAIN = { custom: false, forAll: false, logo: null, colour: '#083A85', shape: 'SQUARE', caption: null };
const say = (data: unknown, ok = true, message = '') => ({ ok, status: ok ? 200 : 403, json: async () => ({ action: ok ? 1 : 0, message, data }) }) as Response;
let root: Root, host: HTMLDivElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); net.mockReset(); forgetLook(); vi.stubGlobal('fetch', vi.fn(async () => say({ ...PLAIN, custom: true, colour: '#0B5D3B' }))); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
const button = (t: string) => [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === t) as HTMLButtonElement;
const show = async (p: Partial<React.ComponentProps<typeof EventQrWizard>> = {}) => { await act(async () => root.render(<EventQrWizard open published eventId="e1" eventTitle="Aline & Eric" onClose={() => {}} {...p} />)); await act(async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); }); };

describe('the QR window', () => {
  it('shows nothing for an event that is not published', async () => { net.mockResolvedValue(say(PLAIN)); await show({ published: false }); expect(document.querySelector('.qd')).toBeNull(); });

  it('lets the host choose a colour, a shape and words, and saves them together', async () => {
    net.mockResolvedValue(say(PLAIN)); await show();
    await act(async () => button('Make it yours').click());
    expect(button('Save my design').disabled).toBe(true);
    await act(async () => button('#7A1A63').click()); await act(async () => button('Dots').click());
    const word = document.querySelector('.qd-word input') as HTMLInputElement;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(word, 'our day'); word.dispatchEvent(new Event('input', { bubbles: true })); });
    expect(document.querySelector('.qd-stand figcaption')!.textContent).toBe('Our day');
    await act(async () => (document.querySelector('.qd-all input') as HTMLInputElement).click());
    net.mockResolvedValue(say({ custom: true, forAll: true, logo: null, colour: '#7A1A63', shape: 'DOTS', caption: 'Our day' }));
    await act(async () => button('Save my design').click());
    const [url, init] = net.mock.calls.at(-1) as [string, RequestInit], form = init.body as FormData;
    expect(url).toBe('https://api.test/api/remote/customer/events/e1/qr-design'); expect(init.method).toBe('POST');
    expect([form.get('colour'), form.get('shape'), form.get('caption'), form.get('forAll'), form.has('logo'), form.has('removeLogo')]).toEqual(['#7A1A63', 'DOTS', 'Our day', 'true', false, false]);
    expect(document.querySelector('.qd-note')!.textContent).toBe('Saved. All your events have your design now.');
    expect(button('Back to the Connekyt design')).toBeTruthy();
  });

  it('says what the server says when it refuses, and keeps what was chosen', async () => {
    net.mockResolvedValue(say(PLAIN)); await show(); await act(async () => button('Make it yours').click()); await act(async () => button('#0B5D3B').click());
    net.mockResolvedValue(say(null, false, 'Please leave web addresses out.')); await act(async () => button('Save my design').click());
    expect(document.querySelector('.qd-note[data-bad]')!.textContent).toBe('Please leave web addresses out.');
    expect(button('#0B5D3B').getAttribute('aria-pressed')).toBe('true'); expect(button('Save my design').disabled).toBe(false);
  });

  it('gives somebody who did not make the event the code in the look of its host, and no way to change it', async () => {
    net.mockResolvedValue(say(null, false, 'Only the host')); await show();
    expect(button('Make it yours')).toBeUndefined(); expect(button('Share')).toBeTruthy();
    expect(document.querySelector('.qd-code')!.innerHTML).toContain('#0B5D3B');
  });

  it('can open the wish page instead of the event', async () => { net.mockResolvedValue(say(PLAIN)); await show(); const a = document.querySelector('.qd-code')!.innerHTML; await act(async () => button('Opens the wish page').click()); expect(document.querySelector('.qd-code')!.innerHTML).not.toBe(a); });
});

it('makes a light colour dark enough for phones and leaves a dark one alone', () => { expect(readable('#083A85')).toBe('#083A85'); for (const c of ['#FFD34D', '#FFFFFF', '#7FB0FF']) expect(onWhite(readable(c))).toBeGreaterThanOrEqual(4.5); });
it('has the same words in every language', () => { const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? keys(v).map((x) => `${k}.${x}`) : [k])); expect(keys(QR_WORDS.fr)).toEqual(keys(QR_WORDS.en)); expect(keys(QR_WORDS.es)).toEqual(keys(QR_WORDS.en)); });
