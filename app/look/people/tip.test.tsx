// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PayNowState } from '../pay/PayNow';
import Tip, { tipSums } from './Tip';

const start = vi.fn(), poll = vi.fn(); let seen: PayNowState;
vi.mock('@/lib/xentripay', () => ({ initiateTipPayment: (...a: unknown[]) => start(...a), pollPaymentStatus: (...a: unknown[]) => poll(...a), getTelecomProvider: (m: string) => m.toUpperCase() }));
vi.mock('@/lib/payments/usePaymentCountry', () => ({ usePaymentCountry: () => ({ country: 'RW', setCountry: vi.fn() }) }));
vi.mock('@/lib/payments/usePaymentOptions', () => ({ usePaymentOptions: () => ({ options: null, loading: false, supported: true }) }));
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/context/CurrencyContext', () => ({ useCurrency: () => ({ currency: 'RWF', currencies: [{ code: 'RWF', rate: 1460, decimals: 0 }], isRateLive: () => true, formatPriceIso: (n: number, c = 'USD') => `${c} ${n}` }) }));
vi.mock('../pay/PayNow', () => ({ default: (p: PayNowState) => { seen = p; return <output>{p.step}{p.failure}</output>; } }));

let at: HTMLDivElement, root: Root; const done = vi.fn();
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; [start, poll, done].forEach((f) => f.mockReset()); vi.useFakeTimers(); at = document.body.appendChild(document.createElement('div')); root = createRoot(at); act(() => root.render(<Tip eventId="ev" name="Grace" onDone={done} />)); });
afterEach(() => { act(() => root.unmount()); at.remove(); vi.useRealTimers(); });
const choose = () => { act(() => { [...document.querySelectorAll('button')].find((b) => b.textContent === 'RWF 5000')!.click(); }); act(() => { seen.onMethod({ methodId: 'mtn', type: 'MOBILE_MONEY', operator: null }); seen.onPhone({ digits: '250788123456', isValid: true } as never); }); };

describe('a tip after a review', () => {
  it('is only thanked for after the money arrived', async () => {
    start.mockResolvedValue({ success: true, data: { refid: 'r' } }); choose(); expect(seen.momoOnly).toBe(true);
    await act(async () => { seen.pay(0); }); expect(start.mock.calls).toEqual([['ev', 5000, 'RWF', '250788123456', 'MTN', undefined, 'RW']]); expect(done).not.toHaveBeenCalled(); expect(seen.step).toBe('processing');
    act(() => poll.mock.calls[0][1].onSuccess()); act(() => { vi.advanceTimersByTime(3000); }); expect(done.mock.calls).toEqual([[true]]);
  });
  it('starts one payment however often it is pressed', async () => {
    start.mockReturnValue(new Promise(() => {})); choose(); await act(async () => { seen.pay(0); seen.pay(0); }); expect(start).toHaveBeenCalledTimes(1);
  });
  it('tells a clear no from an answer that never came', async () => {
    choose(); start.mockResolvedValue({ success: false, error: 'No' }); await act(async () => { seen.pay(0); }); expect([seen.step, seen.failure]).toEqual(['failed', 'declined']);
    act(() => seen.retry()); start.mockRejectedValue(new Error('gone')); await act(async () => { seen.pay(0); }); expect([seen.step, seen.failure]).toEqual(['failed', 'unknown']); expect(done).not.toHaveBeenCalled();
  });
  it('can be left without paying', () => { act(() => { [...document.querySelectorAll('button')].find((b) => /Not now/.test(b.textContent!))!.click(); }); expect(done).toHaveBeenCalledWith(false); expect(start).not.toHaveBeenCalled(); });
  it('offers round sums in every money', () => { expect(tipSums('RWF', 1460)).toEqual([2000, 5000, 10000, 20000]); expect(tipSums('USD', 1)).toEqual([2, 5, 10, 20]); expect(tipSums('KES', 129).every((n) => n % 10 === 0)).toBe(true); });
});
