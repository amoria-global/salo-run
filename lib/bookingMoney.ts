/**
 * Money on a booked photographer's booking. The backend writes each amount in the currency it was declared in
 * (`currency`) and adds a USD copy; the app formats USD, so only the USD copy may be added up or shown.
 * Reading the raw amount as USD once turned RWF 68,881 into RWF 102,243,756.
 */
export interface BookingMoney {
  totalAmount: number;
  paidAmount: number;
  currency?: string | null;
  totalAmountUsd?: number | null;
  paidAmountUsd?: number | null;
  /** False when no payment was declared yet: nothing is owed. Missing means an older backend, treated as billed. */
  billed?: boolean;
  paymentStatus: string;
  status?: string;
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** What is still to pay, in USD, or null when it cannot be told in USD (a currency with no rate). */
export function bookingDueUsd(b: BookingMoney): number | null {
  const total = num(b.totalAmountUsd);
  const paid = num(b.paidAmountUsd);
  if (total !== null && paid !== null) return Math.max(0, total - paid);
  // An older backend sends no currency at all and only USD amounts were ever shown, so the raw amount is the legacy reading.
  if (!b.currency || b.currency.toUpperCase() === 'USD') return Math.max(0, b.totalAmount - b.paidAmount);
  return null;
}

/** A booking the client can still be asked to pay for: billed, not cancelled, not already paid. */
export function bookingIsOwed(b: BookingMoney): boolean {
  return b.billed !== false && b.status !== 'cancelled' && b.paymentStatus !== 'paid';
}

/** The total still owed across bookings, in USD. Bookings that cannot be priced in USD add nothing rather than a wrong figure. */
export function totalOwedUsd(bookings: BookingMoney[]): number {
  return bookings.reduce((sum, b) => {
    const open = b.paymentStatus === 'pending' || b.paymentStatus === 'partially_paid' || b.paymentStatus === 'failed';
    return open && bookingIsOwed(b) ? sum + (bookingDueUsd(b) ?? 0) : sum;
  }, 0);
}

/** An event's declared amount in USD for formatPrice: the backend's USD copy, the raw amount only when it is a USD (or legacy, currency-less) amount, else null. */
export function eventAmountUsd(e: { totalAmount?: number | null; totalAmountUsd?: number | null; currency?: string | null }): number | null {
  const usd = num(e.totalAmountUsd);
  if (usd !== null && usd > 0) return usd;
  const raw = num(e.totalAmount);
  if (raw === null || raw <= 0) return null;
  return !e.currency || e.currency.toUpperCase() === 'USD' ? raw : null;
}
