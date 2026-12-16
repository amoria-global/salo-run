/**
 * The optional donation on a withdrawal comes out of the payout, like the fee (MNY-36). So "You receive" is the net after
 * the fee, less the donation, never below zero. Same rule the server applies and the mobile app shows.
 */
export function receiveAfterDonation(netAfterFee: number, donation: number): number {
  const d = donation > 0 ? donation : 0;
  return Math.max(0, netAfterFee - d);
}
