import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { endOf } from './endOf';

describe('booking somebody again', () => {
  it('ends after the hours of the package, also past midnight', () => { expect(endOf('10:00', 4)).toBe('14:00'); expect(endOf('20:30', 5)).toBe('01:30'); expect(endOf('09:15:00', '1.5')).toBe('10:45'); });
  it('has no end where nobody said one', () => { for (const h of [undefined, null, 0, -1, 24, 'x']) expect(endOf('10:00', h)).toBeUndefined(); expect(endOf('', 4)).toBeUndefined(); });
  it('answers the question about guests, without which the server refuses the booking', () => {
    const sent = readFileSync('app/components/photographers/useBookedPhotographers.tsx', 'utf8').split('/rebook`')[1].split('});')[0];
    expect(sent).toContain('allowWishInvites: false'); expect(sent).toContain('endTime: endOf(');
  });
});
