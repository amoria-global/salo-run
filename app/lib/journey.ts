/**
 * Where a photographer stands, by the rule the server uses for staff and for the public page (PhotographerJourney in the backend): a photo, a
 * place and a specialty make a page, and one picture of the work makes it ready for a decision. The percentage says how strong a profile is.
 * It used to decide who may open the dashboard at all, and since packages count in it, a photographer without a price list could not reach
 * their bookings or their wallet, accepted ones included.
 */
export type Stage = 'UNFINISHED' | 'WAITING' | 'CHANGES' | 'SHOWN' | 'HIDDEN';
export type Need = 'PHOTO' | 'PLACE' | 'SPECIALTY' | 'WORK';
type Who = { profilePicture?: string | null; address?: string | null; specialties?: unknown[] | null; projects?: { projectImage?: string | null }[] | null; profileReviewStatus?: string | null; reviewComment?: string | null } | null | undefined;

export function journeyOf(user: Who): { stage: Stage; needs: Need[]; comment: string } | null {
  if (!user?.profileReviewStatus) return null; // a session from before the server said it: nobody is stopped by what is not known
  const needs: Need[] = [];
  if (!user.profilePicture) needs.push('PHOTO');
  if (!user.address?.trim()) needs.push('PLACE');
  if (!user.specialties?.length) needs.push('SPECIALTY');
  if (!user.projects?.some((p) => p.projectImage?.trim())) needs.push('WORK');
  const said = user.profileReviewStatus.toUpperCase(), page = !needs.some((n) => n !== 'WORK');
  return { stage: said === 'ACCEPTED' ? (page ? 'SHOWN' : 'HIDDEN') : said === 'REJECTED' ? 'CHANGES' : needs.length ? 'UNFINISHED' : 'WAITING', needs, comment: user.reviewComment?.trim() ?? '' };
}
/** Only somebody who has not finished yet is brought to the profile page. */
export const mustFinish = (user: Who) => journeyOf(user)?.stage === 'UNFINISHED';
