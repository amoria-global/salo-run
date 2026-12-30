// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const create = vi.fn(), start = vi.fn(), poll = vi.fn(), money = { currency: 'USD', live: true };
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/providers/AuthProvider', () => ({ useDashboardAuth: () => ({ user: USER }) }));
const USER = { firstName: 'keza', lastName: 'Uwase', email: 'keza@example.com' };
vi.mock('@/app/context/CurrencyContext', () => ({ useCurrency: () => ({ currency: money.currency, currencies: [{ code: 'RWF', rate: 1460 }, { code: 'EUR', rate: 0.92 }], isRateLive: () => money.live, formatPriceIso: (n: number, c = 'USD') => `${c} ${n}` }) }));
vi.mock('@/lib/donationApi', () => ({ createPublicDonation: (...a: unknown[]) => create(...a), initiateDonationPayment: (...a: unknown[]) => start(...a), pollDonationStatus: (...a: unknown[]) => poll(...a), getDonationTiers: () => Promise.resolve({ success: false }) }));
vi.mock('@/lib/payments/usePaymentCountry', () => ({ usePaymentCountry: () => ({ country: 'RW', setCountry: () => {} }) }));
vi.mock('@/lib/payments/usePaymentOptions', () => ({ usePaymentOptions: () => ({ options: null, loading: false, supported: true }) }));
type Now = { step: string; failure: string; due: number; from: string; noMore: boolean; pay: (n: number) => void; retry: () => void; onMethod: (m: object) => void; onPhone: (v: object) => void };
let now: Now;
vi.mock('../pay/PayNow', () => ({ default: (p: Now) => { now = p; return <p id="pay">{p.step} {p.failure}</p>; } }));

import Give, { sumsIn } from './Give';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
const chips = () => [...document.querySelectorAll<HTMLButtonElement>('.ln-chip')], go = () => document.querySelector<HTMLButtonElement>('.gv-go')!, flush = () => act(async () => { await Promise.resolve(); });
const show = () => { root = createRoot(document.body.appendChild(document.createElement('div'))); act(() => root!.render(<Give role="client" />)); };
const opened = async () => { show(); act(() => chips()[1].click()); act(() => go().click()); act(() => { now.onMethod({ methodId: 'mtn', type: 'MOBILE_MONEY', operator: { id: 'MTN' } }); now.onPhone({ isValid: true, digits: '250788123456' }); }); await flush(); };
beforeEach(() => { vi.clearAllMocks(); money.currency = 'USD'; money.live = true; create.mockResolvedValue({ success: true, data: { id: 'd1' } }); });
afterEach(() => { act(() => root?.unmount()); document.body.innerHTML = ''; });

describe('sums', () => {
  it('are round numbers near the ones the team set, never the same digits in another money', () => {
    expect(sumsIn([1000, 2000, 5000, 10000], 'RWF', 1460, 1460)).toEqual([1000, 2000, 5000, 10000]);
    expect(sumsIn([1000, 2000, 5000, 10000], 'USD', 1460, 1)).toEqual([0.7, 1.5, 3.5, 7]);
  });
  it('stay in francs when no rate is known, so a thousand francs never become a thousand dollars', () => { money.live = false; show(); expect(chips()[0].textContent).toBe('RWF 1000'); });
});

describe('paying a gift', () => {
  it('writes it down with its money and starts the payment with the chosen way', async () => {
    start.mockResolvedValue({ success: true, data: { refid: 'r1' } }); await opened();
    expect(now).toMatchObject({ due: 1.5, from: 'USD', noMore: true });
    await act(async () => { now.pay(0); });
    expect(create).toHaveBeenCalledWith({ amount: '1.5', currencyCode: 'USD', donorName: 'Keza Uwase', donorEmail: 'keza@example.com', message: 'Family Support donation' });
    expect(start).toHaveBeenCalledWith(expect.objectContaining({ donationId: 'd1', phone: '250788123456', telecomProvider: 'MTN', paymentMethod: 'MOBILE_MONEY', country: 'RW' }));
  });
  it('stays the same gift when another currency is chosen inside the payment window', async () => {
    start.mockResolvedValue({ success: true, data: { refid: 'r1' } }); await opened();
    money.currency = 'EUR'; act(() => root!.render(<Give role="client" />)); expect(now).toMatchObject({ due: 1.5, from: 'USD' });
    await act(async () => { now.pay(0); }); expect(create.mock.calls[0][0]).toMatchObject({ amount: '1.5', currencyCode: 'USD' });
  });
  it('is not started twice by two presses', async () => {
    start.mockReturnValue(new Promise(() => {})); await opened();
    await act(async () => { now.pay(0); now.pay(0); }); expect(start).toHaveBeenCalledTimes(1);
  });
  it('is written down once, however often somebody tries again after a refusal', async () => {
    start.mockResolvedValue({ success: false, error: 'Not enough money' }); await opened();
    await act(async () => { now.pay(0); }); expect(now).toMatchObject({ step: 'failed', failure: 'declined' });
    act(() => now.retry()); await act(async () => { now.pay(0); }); expect(create).toHaveBeenCalledTimes(1); expect(start).toHaveBeenCalledTimes(2);
  });
  it('is never called a failure when the answer did not come', async () => {
    start.mockResolvedValue({ success: false, ambiguous: true }); await opened();
    await act(async () => { now.pay(0); }); expect(now).toMatchObject({ step: 'failed', failure: 'unknown' });
  });
  it('carries no name when somebody gives without one', async () => {
    start.mockResolvedValue({ success: true, data: { refid: 'r1' } }); show(); act(() => document.querySelector<HTMLInputElement>('.gv-hide input')!.click()); act(() => chips()[0].click()); act(() => go().click());
    act(() => { now.onMethod({ methodId: 'mtn', type: 'MOBILE_MONEY', operator: { id: 'MTN' } }); now.onPhone({ isValid: true, digits: '250788123456' }); });
    await act(async () => { now.pay(0); }); expect(create.mock.calls[0][0]).toMatchObject({ donorName: undefined, donorEmail: undefined });
  });
});
