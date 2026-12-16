import { describe, expect, it } from 'vitest';
import { receiveAfterDonation } from './withdrawalDonation';

describe('receiveAfterDonation (MNY-36)', () => {
  it('takes the donation off the net after the fee', () => {
    expect(receiveAfterDonation(98, 5)).toBe(93);
  });
  it('is the net with no donation, a negative one or NaN', () => {
    expect(receiveAfterDonation(98, 0)).toBe(98);
    expect(receiveAfterDonation(98, -4)).toBe(98);
    expect(receiveAfterDonation(98, NaN)).toBe(98);
  });
  it('never goes below zero', () => {
    expect(receiveAfterDonation(3, 5)).toBe(0);
  });
});
