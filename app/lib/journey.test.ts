import { describe, expect, it } from 'vitest';
import { journeyOf, mustFinish } from './journey';

const whole = { profilePicture: 'a', address: 'Kigali', specialties: [{}], projects: [{ projectImage: 'b' }], profileReviewStatus: 'PENDING' };
describe('where a photographer stands', () => {
  it('without a price list one is ready, and the dashboard is open', () => { expect(journeyOf(whole)?.stage).toBe('WAITING'); expect(mustFinish(whole)).toBe(false); });
  it('an accepted photographer is never locked out', () => { expect(mustFinish({ profileReviewStatus: 'ACCEPTED' })).toBe(false); expect(journeyOf({ ...whole, address: ' ', profileReviewStatus: 'ACCEPTED' })?.stage).toBe('HIDDEN'); });
  it('a project without a picture is not work', () => expect(journeyOf({ ...whole, projects: [{ projectImage: '' }] })).toMatchObject({ stage: 'UNFINISHED', needs: ['WORK'] }));
  it('carries what the team asked for', () => expect(journeyOf({ ...whole, profileReviewStatus: 'REJECTED', reviewComment: 'A clearer photo' })).toMatchObject({ stage: 'CHANGES', comment: 'A clearer photo' }));
  it('an old session stops nobody', () => { expect(journeyOf({})).toBeNull(); expect(mustFinish(undefined)).toBe(false); });
});
