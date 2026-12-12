import { describe, expect, it } from 'vitest';
import { bookingDueUsd, bookingIsOwed, totalOwedUsd, type BookingMoney } from './bookingMoney';

const b = (o: Partial<BookingMoney>): BookingMoney => ({ totalAmount: 0, paidAmount: 0, paymentStatus: 'pending', status: 'upcoming', ...o });

describe('booking money', () => {
  it('adds the USD copy, never the raw RWF amount (RWF 68,881 once showed as RWF 102 million)', () => {
    const rows = [
      b({ totalAmount: 60000, currency: 'RWF', totalAmountUsd: 41.4, paidAmountUsd: 0, billed: true }),
      b({ totalAmount: 7830, currency: 'RWF', totalAmountUsd: 5.4, paidAmountUsd: 0, billed: true }),
    ];
    expect(totalOwedUsd(rows)).toBeCloseTo(46.8, 5);
  });

  it('a booking with no declaration is not owed, a cancelled one is not owed, a paid one is not owed', () => {
    expect(bookingIsOwed(b({ billed: false }))).toBe(false);
    expect(bookingIsOwed(b({ status: 'cancelled', billed: true }))).toBe(false);
    expect(bookingIsOwed(b({ paymentStatus: 'paid', billed: true }))).toBe(false);
    expect(bookingIsOwed(b({ billed: true }))).toBe(true);
    expect(totalOwedUsd([b({ billed: false, totalAmountUsd: 99, paidAmountUsd: 0, currency: 'USD' })])).toBe(0);
  });

  it('an older backend that sends no billed flag keeps the old reading', () => {
    expect(bookingIsOwed(b({}))).toBe(true);
    expect(bookingDueUsd(b({ totalAmount: 100, paidAmount: 40 }))).toBe(60);
  });

  it('a currency with no USD copy adds nothing instead of a wrong number', () => {
    expect(bookingDueUsd(b({ totalAmount: 60000, currency: 'RWF', totalAmountUsd: null, paidAmountUsd: null, billed: true }))).toBeNull();
    expect(totalOwedUsd([b({ totalAmount: 60000, currency: 'RWF', billed: true })])).toBe(0);
  });

  it('part paid bookings owe the remainder, and never go negative', () => {
    expect(bookingDueUsd(b({ currency: 'RWF', totalAmountUsd: 10, paidAmountUsd: 4, billed: true }))).toBe(6);
    expect(bookingDueUsd(b({ currency: 'RWF', totalAmountUsd: 10, paidAmountUsd: 12, billed: true }))).toBe(0);
  });
});

import { eventAmountUsd } from './bookingMoney';
describe('event amount', () => {
  it('uses the USD copy, never an RWF amount read as USD', () => {
    expect(eventAmountUsd({ totalAmount: 60000, currency: 'RWF', totalAmountUsd: 41.4 })).toBe(41.4);
    expect(eventAmountUsd({ totalAmount: 60000, currency: 'RWF', totalAmountUsd: 0 })).toBeNull();
  });
  it('a USD or currency-less (older backend) amount is its own USD value', () => {
    expect(eventAmountUsd({ totalAmount: 25, currency: 'USD' })).toBe(25);
    expect(eventAmountUsd({ totalAmount: 25 })).toBe(25);
    expect(eventAmountUsd({ totalAmount: 0 })).toBeNull();
  });
});
