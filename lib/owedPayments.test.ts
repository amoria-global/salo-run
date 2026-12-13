import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isOwedType } from './owedPayments';

/**
 * A client owes a booking balance and a photobook's extras. A stream ticket, a gift, a tip or a face search is a purchase
 * they chose to start, and a viewer's unfinished one on the client's own event is not theirs to pay. The pages listed all
 * of them with "Pay now", and the pending modal demanded them on every page.
 */
describe('isOwedType', () => {
  it('owes a booking and photobook extras, in any case', () => {
    for (const t of ['BOOKING', 'booking', 'Booking', 'PHOTOBOOK_EXTRAS', ' photobook_extras ']) expect(isOwedType(t)).toBe(true);
  });

  it('does not owe a stream ticket, a gift, a tip, a face search or a photo purchase', () => {
    for (const t of ['STREAMING', 'GIFT', 'TIP', 'FACE_RECOGNITION', 'PHOTO_PURCHASE', 'DONATION']) expect(isOwedType(t)).toBe(false);
  });

  it('treats an old row with no type as a booking', () => {
    for (const t of [undefined, null, '']) expect(isOwedType(t as string)).toBe(true);
  });
});

describe('the screens use it', () => {
  const read = (f: string) => readFileSync(path.resolve(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');

  it('the client payments page only offers Pay now on what is owed', () => {
    expect(read('app/pages/client/payments.tsx')).toMatch(/payment\.escrowStatus !== 'HELD' && isOwedType\(payment\.eventType\) && \(/);
  });

  it('the glass client payments view only offers Pay now and Retry on what is owed', () => {
    const src = read('app/components/glass/pages/GlassClientPayments.tsx');
    expect(src).toMatch(/!held && owed \? \(/);
    expect(src).toMatch(/p\.status === 'failed' && owed \?/);
  });

  it('the pending modal keeps only what is owed', () => {
    expect(read('app/components/PendingMilestonePaymentModal.tsx')).toMatch(/\.filter\(\(d: \{ paymentType\?: string \}\) => isOwedType\(d\.paymentType\)\)/);
  });
});
