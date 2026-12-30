// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientsController } from '@/app/components/clients/usePhotographerClients';
import type { BookedPhotographersController } from '@/app/components/photographers/useBookedPhotographers';
import Clients from './Clients';
import Crew from './Crew';

const fetched = vi.fn();
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/context/CurrencyContext', () => ({ useCurrency: () => ({ formatPriceIso: (n: number, c = 'USD') => `${c} ${n}` }) }));
vi.mock('@/app/providers/AuthProvider', () => ({ useDashboardAuth: () => ({ user: {} }), dashboardAuthFetch: (...a: unknown[]) => fetched(...a) }));
vi.mock('@/app/components/UnlockModal', () => ({ default: ({ payment }: { payment: { amountNum: number; paidAmount: number; declarationId: string } }) => <output>{JSON.stringify(payment)}</output> }));

let at: HTMLDivElement, root: Root;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; fetched.mockReset(); at = document.body.appendChild(document.createElement('div')); root = createRoot(at); });
afterEach(() => { act(() => root.unmount()); at.remove(); });
const press = async (word: RegExp) => { await act(async () => { [...document.querySelectorAll('button')].reverse().find((b) => word.test(b.textContent ?? ''))!.click(); }); };

const booking = { id: 'b', declarationId: 'd', eventName: 'gusaba', eventType: 'Wedding', eventDate: '2026-12-21', totalAmount: 50000, paidAmount: 20000, totalAmountUsd: 34.25, paidAmountUsd: 13.7, currency: 'RWF', billed: true, paymentStatus: 'partially_paid', status: 'upcoming' };
const one = { id: 'p', firstName: 'patrick', lastName: 'nshuti', location: {}, bookings: [booking], portfolioImages: [], specializations: [], totalBookingsWithClient: 1 };
const crew = (more: object = {}) => { const c = { photographers: [one], filteredPhotographers: [one], photographersWithPendingPayments: [one], photographersLoaded: true, specializations: [], activeTab: 'all', totalPendingAmount: 20.55, userRole: 'client', hasCompletedEvent: () => false, rebookPackages: [], rebookEvents: [], handleSendBookingRequest: vi.fn(), ...Object.fromEntries(['setIsSubmittingReport', 'setShowReportModal', 'setReportReason', 'setReportDescription'].map((k) => [k, vi.fn()])), ...more }; act(() => root.render(<Crew ctl={c as unknown as BookedPhotographersController} />)); return c; };

describe('booked photographers', () => {
  it('asks to pay what is left in dollars, not the francs of the booking read as dollars', () => {
    crew({ showPaymentModal: true, paymentBooking: { photographer: one, booking } }); const p = JSON.parse(document.querySelector('output')!.textContent!);
    expect(p.amountNum - p.paidAmount).toBeCloseTo(20.55); expect(p.declarationId).toBe('d'); expect(document.body.textContent).not.toMatch(/30000/);
  });
  it('sends a new booking only when its button is pressed and everything is there', () => {
    const base = { showRebookModal: true, rebookPhotographer: one, rebookPackages: [{ id: 'k', name: 'Two hours' }], rebookPackageId: 'k', rebookEventType: 'Wedding', rebookDate: '2027-01-02', rebookTime: '10:00' }, submit = () => act(() => { document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });
    let c = crew(base); submit(); expect(c.handleSendBookingRequest).not.toHaveBeenCalled();
    c = crew({ ...base, rebookLocation: 'Kigali' }); expect(c.handleSendBookingRequest).not.toHaveBeenCalled(); submit(); expect(c.handleSendBookingRequest).toHaveBeenCalledTimes(1);
  });
  it('says when a report did not arrive', async () => {
    fetched.mockResolvedValue({ ok: true, json: async () => ({ action: 0 }) }); crew({ showReportModal: true, reportPhotographer: one, reportReason: 'Other' });
    await press(/^Send$/); expect(document.querySelector('[role="alert"]')?.textContent).toMatch(/could not be sent/);
  });
});

describe('clients', () => {
  it('declines a request only after asking, and shows why it did not work', async () => {
    const no = vi.fn(), b = { id: 'q', clientName: 'diane' };
    act(() => root.render(<Clients ctl={{ clients: [], filteredClients: [], clientsWithPendingPayments: [], bookings: [b], filteredBookings: [b], pendingCount: 1, pageTab: 'bookings', getBookingStatus: () => 'pending', getBookingClientName: () => 'diane', getBookingAmount: () => 5, getBookingCurrency: () => 'USD', rejectBooking: no, bookingError: 'Too late' } as unknown as ClientsController} />));
    expect(document.querySelector('[role="alert"]')?.textContent).toBe('Too late'); await press(/^Decline$/); expect(no).not.toHaveBeenCalled(); expect(document.querySelector('[role="dialog"]')?.textContent).toMatch(/Decline Diane\?/);
    await press(/^Decline$/); expect(no).toHaveBeenCalledWith('q');
  });
});
