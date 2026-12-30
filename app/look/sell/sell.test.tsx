// @vitest-environment happy-dom
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ask = vi.fn(), can = vi.fn<(p: string) => boolean>(() => true);
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/providers/AuthProvider', () => ({ dashboardAuthFetch: (...a: unknown[]) => ask(...a), useDashboardAuth: () => ({ user: { id: 'u' } }) }));
vi.mock('@/lib/api', () => ({ getApiUrl: () => '' }));
vi.mock('@/app/lib/usePermissions', () => ({ usePermissions: () => ({ hasPermission: can }) }));
vi.mock('@/lib/paymentLimits', () => ({ usePaymentLimit: () => null, priceError: () => null }));
vi.mock('@/app/lib/imageQuality', () => ({ guardImageInput: (f: unknown) => f, screenFiles: (f: File[]) => Promise.resolve(f) }));
vi.mock('next/dynamic', () => ({ default: () => () => null }));

import Sell, { stateOf } from './Sell';
import SellForm from './SellForm';
import type { SellAlbum } from './api';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
const show = async (x: ReactNode) => { root = createRoot(document.body.appendChild(document.createElement('div'))); await act(async () => root!.render(x)); await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const button = (t: string) => [...document.querySelectorAll('button')].filter((b) => b.textContent === t).pop()!, press = (t: string) => act(async () => { button(t).click(); }), text = () => document.body.textContent ?? '';
const says = (ok: boolean, data: unknown = null, message = '') => Promise.resolve({ ok: true, json: () => Promise.resolve({ action: ok ? 1 : 0, data, message }) });
const album = (o: Partial<SellAlbum>): SellAlbum => ({ id: 'a1', title: 'lake kivu', contentApprovalStatus: 'DRAFT', imageCount: 3, pricePerImage: 5800, currencyAbbreviation: 'RWF', images: [{ id: 'p1', fileUrl: '/1.jpg' }], ...o });
let list: SellAlbum[];
beforeEach(() => { ask.mockReset(); can.mockImplementation(() => true); list = [album({})]; ask.mockImplementation((u: string) => (u.endsWith('/albums') ? says(true, list) : says(true, { categories: [] }))); });
afterEach(() => { act(() => root?.unmount()); document.body.innerHTML = ''; });
const page = () => show(<Sell currencies={[{ id: 'm1', code: 'RWF' }]} openSignal={0} />);

describe('what is for sale', () => {
  it('is on sale only when it is accepted and published', () => {
    expect(stateOf({ contentApprovalStatus: 'APPROVED', isPublished: true })).toBe('LIVE');
    expect(stateOf({ contentApprovalStatus: 'APPROVED', isPublished: false })).toBe('APPROVED');
    expect(stateOf({ contentApprovalStatus: 'DRAFT', isPublished: true })).toBe('DRAFT');
  });
  it('shows the price in the money it was set in, and leaves other albums out', async () => {
    list = [album({}), { id: 'b', title: 'A wedding' }]; await page();
    expect(text()).toContain('RWF 5,800'); expect(text()).not.toContain('A Wedding');
  });
  it('asks before an album is sent or deleted, and says when the server refuses', async () => {
    await page(); await press('Send it to us'); expect(ask).not.toHaveBeenCalledWith(expect.stringContaining('/submit'), expect.anything()); expect(text()).toContain('You cannot change it in the meantime');
    ask.mockImplementationOnce(() => says(false, null, 'Your account is paused.')); await press('Send it to us'); expect(text()).toContain('Your account is paused.');
  });
  it('gives nobody a button their role does not allow', async () => { can.mockImplementation((p) => p === 'albums.view'); await page(); for (const b of ['Send it to us', 'Photos and prices', 'New album to sell']) expect(button(b)).toBeUndefined(); });
});

describe('changing an album', () => {
  it('goes on with the photos that are left when one could not be uploaded', async () => {
    URL.createObjectURL = () => `blob:${Math.random()}`; URL.revokeObjectURL = () => {};
    const done = vi.fn(); await show(<SellForm album={album({})} kinds={[]} currencies={[{ id: 'm1', code: 'RWF' }]} onChanged={() => {}} onClose={done} />);
    const input = [...document.querySelectorAll<HTMLInputElement>('input[type=file]')].pop()!, drop = document.querySelector('.sell-drop')!; expect(input.multiple).toBe(true);
    const files = ['1', '2'].map((n) => new File(['x'], `${n}.jpg`, { type: 'image/jpeg' })), e = new Event('drop', { bubbles: true, cancelable: true }); Object.assign(e, { dataTransfer: { files } });
    await act(async () => { drop.dispatchEvent(e); await new Promise((r) => setTimeout(r, 30)); });
    const sent: string[] = []; let broken = true;
    ask.mockImplementation((u: string, init: RequestInit) => { sent.push(`${init.method} ${u.split('/albums/')[1]}`); if (u.endsWith('/images') && sent.filter((s) => s.includes('images')).length === 2 && broken) { broken = false; return says(false, null, 'The line broke.'); } return says(true); });
    await press('Save'); expect(text()).toContain('The line broke.'); expect(text()).toContain('One photo could not be uploaded yet'); expect(done).not.toHaveBeenCalled();
    await press('Save'); expect(sent.filter((s) => s === 'POST a1/images')).toHaveLength(3); expect(done).toHaveBeenCalledWith('Saved');
  });
});
