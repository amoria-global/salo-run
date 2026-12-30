// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const select = vi.fn(), overview = vi.fn();
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/context/ThemeContext', () => ({ useTheme: () => ({ colors: {} }) }));
vi.mock('@/app/look/LookContext', () => ({ useLook: () => true }));
vi.mock('../talk/Inbox', () => ({ Face: () => null }));
vi.mock('@/lib/api', () => ({ getApiUrl: () => '' }));
vi.mock('@/app/lib/hybridBooking', async (real) => ({ ...(await real<object>()), selectEventPhotographer: (...a: unknown[]) => select(...a), getCandidatesOverview: () => overview(), getHybridOptions: () => Promise.resolve({ escrowOptions: [50, 70, 100] }), syncServerClock: () => {} }));
import Modal from '@/app/components/hybrid/CandidatesShortlistModal';
import { differs } from './Answers';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root; const chosen = vi.fn(), text = () => document.body.textContent ?? '';
const press = (s: string | RegExp) => act(async () => { [...document.querySelectorAll('button')].find((b) => (typeof s === 'string' ? (b.getAttribute('aria-label') ?? b.textContent) === s : s.test(b.textContent ?? '')))!.click(); });
const who = (o = {}) => ({ candidateId: 'c1', photographerId: 'p1', photographerName: 'blaise hirwa', name: 'blaise hirwa', recommendationTier: 'HIGH', smartTier: 'PREMIUM', specialties: [], city: 'Kigali', matchedPackageCurrency: 'USD', deliveryPolicy: 'CLIENT', pricingMode: 'CLIENT_OFFER', ...o });
const open = async (data = {}) => {
  overview.mockResolvedValue({ eventId: 'e', eventTitle: 'Our wedding', matchStatus: 'ACTIVE', status: 'MATCHING', minBudget: 80000, maxBudget: 100000, candidates: [who()], tierCounts: {}, invitedCount: 3, pendingCount: 2, declinedCount: 0, expiredCount: 0, noLongerAvailableCount: 0, canRepost: true, canConvertToDirect: true, ...data });
  root = createRoot(document.body.appendChild(document.createElement('div'))); await act(async () => { root.render(<Modal isOpen eventId="e" onClose={() => {}} onPhotographerSelected={chosen} onRepost={() => {}} />); }); await act(async () => { await Promise.resolve(); });
};
beforeEach(() => { vi.clearAllMocks(); vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ json: () => Promise.resolve({ action: 1, data: [{ id: 'k1', packageName: 'full day', price: 450, currencyAbbreviation: 'USD' }] }) }))); });
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; vi.unstubAllGlobals(); });
const toPrice = async () => { await press('Look at Blaise Hirwa'); await press('Choose them'); await act(async () => { await Promise.resolve(); await Promise.resolve(); }); };

describe('agreeing on a price', () => {
  it('shows the own offer in francs, also when the photographer prices in dollars', async () => {
    await open(); await toPrice(); expect(text()).toContain('Your own offerThey said yes to it.RWF 100,000'); expect(text()).toContain('Book and pay RWF 50,000'); expect(text()).not.toContain('USD 50,000');
  });
  it('goes straight to the payment when the server asks for what was shown', async () => {
    select.mockResolvedValue({ declarationId: 'd', depositAmount: 50000, currency: 'RWF', escrowPercentage: 50 }); await open(); await toPrice(); await press(/^Book and pay/);
    expect(chosen).toHaveBeenCalledWith('p1', expect.objectContaining({ declarationId: 'd' }), expect.anything());
  });
  it('stops and says so when the server asks for another sum', async () => {
    select.mockResolvedValue({ declarationId: 'd', depositAmount: 225, currency: 'USD', escrowPercentage: 50 }); await open(); await toPrice(); await press(/^Book and pay/);
    expect(chosen).not.toHaveBeenCalled(); expect(text()).toContain('The sum is USD 225, not RWF 50,000'); expect(text()).toContain('Nothing has been paid yet.');
    await press('Go to payment'); expect(chosen).toHaveBeenCalledTimes(1);
  });
  it('does not offer a price the photographer never said yes to', async () => {
    await open({ candidates: [who({ deliveryPolicy: 'PHOTOGRAPHER_PACKAGE', pricingMode: 'PACKAGE', matchedPackageId: 'k1', matchedPackageName: 'full day', matchedPackagePrice: 450 })] }); await toPrice();
    const own = [...document.querySelectorAll('label')].find((l) => l.textContent!.startsWith('Your own offer'))!; expect(own.querySelector('input')!.disabled).toBe(true); expect(own.textContent).toContain('They asked for the price of a package');
    expect(text()).toContain('Book and pay USD 225');
  });
  it('shows an accepted offer in francs when only the delivery is theirs', async () => { await open({ candidates: [who({ deliveryPolicy: 'PHOTOGRAPHER_PACKAGE', pricingMode: 'CLIENT_OFFER' })] }); expect(text()).toContain('RWF 100,000Takes your offer'); });
  it('books once, however often it is pressed', async () => {
    select.mockReturnValue(new Promise(() => {})); await open(); await toPrice(); await press(/^Book and pay/); expect([...document.querySelectorAll('button')].find((b) => b.textContent === 'Booking')!.disabled).toBe(true); expect(select).toHaveBeenCalledTimes(1);
  });
  it('knows a franc of rounding from another sum', () => { const b = { currency: 'RWF', expectedCurrency: 'RWF' }; expect(differs({ ...b, due: 50001, expected: 50000 })).toBe(false); expect(differs({ ...b, due: 60000, expected: 50000 })).toBe(true); expect(differs({ due: 50, currency: 'USD', expected: 50, expectedCurrency: 'RWF' })).toBe(true); expect(differs({ ...b, due: null, expected: 5 })).toBe(false); });
});
describe('before anybody said yes', () => {
  it('says that they are thinking, and offers a way on when time is over', async () => {
    await open({ candidates: [] }); expect(text()).toContain('2 photographers are deciding now'); act(() => root.unmount()); document.body.innerHTML = '';
    await open({ candidates: [], matchStatus: 'EXPIRED', pendingCount: 0 }); expect(text()).toContain('nobody said yes'); expect(text()).toContain('Ask again'); expect(text()).toContain('Choose somebody myself');
  });
});
