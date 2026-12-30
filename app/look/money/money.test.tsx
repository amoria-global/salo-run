// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PayNow, { type PayNowState } from '../pay/PayNow';
import Withdraw, { type WithdrawView } from './Withdraw';

vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/context/CurrencyContext', () => ({ useCurrency: () => ({ currency: 'USD', currencies: [{ code: 'USD' }], setCurrency: vi.fn(), formatPriceIso: (n: number) => `USD ${n.toFixed(2)}` }) }));
vi.mock('../theme', () => ({ useThemeNow: () => 'dark' }));
vi.mock('@/app/components/phone/InternationalPhoneInput', () => ({ default: () => null }));
vi.mock('@/app/components/OtpInput', () => ({ default: () => <input id="withdraw-otp" /> }));

let at: HTMLDivElement, root: Root;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; at = document.body.appendChild(document.createElement('div')); root = createRoot(at); });
afterEach(() => { act(() => root.unmount()); at.remove(); });
const buttons = () => [...document.querySelectorAll('button, a')].map((b) => b.textContent?.trim() || b.getAttribute('aria-label') || '');
const press = (word: RegExp) => act(() => { [...document.querySelectorAll('button')].find((b) => word.test(b.textContent ?? ''))!.click(); });

const pay = (more: Partial<PayNowState>): PayNowState => ({ step: 'select', failure: 'unknown', error: '', loading: false, refid: '', title: 'A Wedding', due: 20, country: 'RW', onCountry: vi.fn(), options: null, loadingOptions: false, supported: true, method: 'card', onMethod: vi.fn(), phone: null, onPhone: vi.fn(), pay: vi.fn(), retry: vi.fn(), close: vi.fn(), held: true, ...more });
describe('the payment window', () => {
  it('never offers to pay again, and never says declined, while the end is not known', () => {
    act(() => root.render(<PayNow {...pay({ step: 'failed', failure: 'unknown', error: 'No answer' })} />));
    expect(document.body.textContent).toMatch(/do not pay again yet/); expect(document.body.textContent).not.toMatch(/declined/i);
    expect(buttons().filter((b) => /different way|try again|pay usd/i.test(b))).toEqual([]);
  });
  it('offers another way only after a clear no', () => {
    const retry = vi.fn(); act(() => root.render(<PayNow {...pay({ step: 'failed', failure: 'declined', retry })} />));
    press(/different way/); expect(retry).toHaveBeenCalledTimes(1);
  });
  it('asks once about a donation, and starts exactly one payment for either answer', () => {
    const go = vi.fn(); act(() => root.render(<PayNow {...pay({ pay: go })} />));
    press(/Continue/); expect(go).not.toHaveBeenCalled();
    press(/Not now/); expect(go.mock.calls).toEqual([[0]]);
  });
});

const out = (more: Partial<WithdrawView>): WithdrawView => ({ step: 'form', twoFactorOn: true, ratesReady: true, error: '', kycRequired: false, close: vi.fn(), retry: vi.fn(), reload: vi.fn(), openKyc: vi.fn(), kyc: null, total: 'USD 100.00', balanceFailed: false, money: { code: 'USD', list: ['USD', 'RWF'], set: vi.fn() }, amount: '50', setAmount: vi.fn(), share: () => '50', empty: false, amountError: '', sources: [], setSource: vi.fn(), accounts: [{ id: 'a', type: 'mtn', label: 'MTN', accountNumber: '078', accountName: 'Me' }], account: 'a', setAccount: vi.fn(), accountsLoading: false, accountsFailed: false, prefs: '/p?tab=payments', security: '/p?tab=security', gifts: [], gift: '', setGift: vi.fn(), ownGift: '', setOwnGift: vi.fn(), ready: true, busy: false, go: vi.fn(), slip: null, sentTo: '', asksCode: true, code: '', setCode: vi.fn(), verify: vi.fn(), verifying: false, locked: 0, shake: 0, codeError: '', triesLeft: 3, back: vi.fn(), resend: vi.fn(), resendIn: 0, resending: false, ...more });
const show = (more: Partial<WithdrawView>) => act(() => root.render(<Withdraw {...out(more)} />));
describe('taking money out', () => {
  it('shows no form before two-step login, live rates and the check itself have answered', () => {
    for (const gate of [{ twoFactorOn: false }, { twoFactorOn: null }, { ratesReady: false }]) { show(gate); expect(document.querySelector('form')).toBeNull(); }
    show({ twoFactorOn: false }); expect(document.querySelector('a[href="/p?tab=security"]')).not.toBeNull();
    show({}); expect(document.querySelector('form')).not.toBeNull();
  });
  it('sends nothing while something is missing or already on its way', () => {
    const go = vi.fn(); const submit = () => act(() => { document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    show({ go, ready: false }); submit(); show({ go, busy: true }); submit(); expect(go).not.toHaveBeenCalled();
    show({ go }); submit(); expect(go).toHaveBeenCalledTimes(1);
  });
  it('does not mistake accounts that did not load for having none', () => {
    show({ accounts: [], accountsFailed: true }); expect(buttons()).not.toContain('Add an account');
    show({ accounts: [] }); expect(buttons()).toContain('Add an account');
  });
  it('asks for the identity check instead of trying again when the server wants it', () => {
    const openKyc = vi.fn(); show({ step: 'failed', kycRequired: true, openKyc }); expect(buttons()).not.toContain('Try again');
    press(/identity/); expect(openKyc).toHaveBeenCalled();
  });
});
