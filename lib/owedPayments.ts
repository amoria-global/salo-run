/**
 * What a client OWES, as opposed to what they chose to start. A booking balance and a photobook's extras are bills. A
 * stream ticket, a gift, a tip or a face search is a purchase: an unfinished one is an abandoned checkout, and a viewer's
 * unfinished one on the client's own event is not the client's to pay at all. Showing those with a "Pay now" button asked
 * clients to pay for things they never owed, through the booking path. An old row with no type is a booking.
 */
const OWED_TYPES = new Set(['BOOKING', 'PHOTOBOOK_EXTRAS']);

export function isOwedType(paymentType: string | null | undefined): boolean {
  if (!paymentType) return true;
  return OWED_TYPES.has(paymentType.trim().toUpperCase());
}
