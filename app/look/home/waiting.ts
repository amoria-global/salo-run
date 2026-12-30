/**
 * What waits for somebody, in the order it matters. Plain rules without screen or server, so they can be tested. Nothing here decides who
 * may do what: it only gathers what the server already said, for all three roles in one list.
 */
import type { Pb } from '@/lib/photobooks';
import { nextAction } from '@/lib/photobooks';

export type Kind = 'live' | 'pay' | 'request' | 'booking' | 'bookLook' | 'bookPay' | 'bookEdit' | 'bookSend' | 'deliver' | 'publish' | 'archived' | 'letters' | 'proof' | 'proofAgain' | 'wallet';
export type Waiting = {
  kind: Kind; id: string;
  /** What it is about: an event, a book, a person. */
  name: string;
  href?: string; picture?: string; amount?: number; count?: number; date?: string;
  /** When the chance to answer ends. */
  until?: string;
};

export type EventRow = {
  id?: string; title?: string; date?: string; eventDate?: string; startTime?: string | null; endTime?: string | null; status?: string | null; eventStatus?: string | null; streamStatus?: string | null; hasLiveStream?: boolean; isPublished?: boolean | null;
  location?: string | { address?: string; city?: string } | null; eventPhoto?: string | null; coverImage?: string | null; albumDelivered?: boolean | null; maxGuests?: number | null; clientName?: string | null; packageName?: string | null; photographer?: { firstName?: string; lastName?: string; displayName?: string } | null; eventCategory?: { name?: string } | string | null; eventType?: string | null;
};
export type Request = { candidateId?: string; eventTitle?: string; eventType?: string; eventDate?: string; city?: string; responseDeadlineAt?: string | null; minBudget?: number | null; maxBudget?: number | null; currency?: string | null };
export type AlbumRow = { id?: string; title?: string; eventId?: string | null };

const OVER = new Set(['completed', 'cancelled', 'canceled', 'rejected', 'declined', 'ended']);
const low = (s?: string | null) => (s ?? '').toLowerCase();
export const dayOf = (e: EventRow) => (e.date || e.eventDate || '').slice(0, 10);
export const isOver = (e: EventRow) => OVER.has(low(e.status)) || OVER.has(low(e.eventStatus));
/** Broadcasting now: the lists say it in one of two places. */
export const isLive = (e: EventRow) => low(e.status) === 'ongoing' || ['live', 'connected', 'started'].includes(low(e.streamStatus));
export const isPending = (e: EventRow) => low(e.status) === 'pending' || low(e.eventStatus) === 'pending';
export const placeOf = (e: EventRow) => (typeof e.location === 'object' && e.location ? [e.location.address, e.location.city].filter(Boolean).join(', ') : e.location) || '';
export const pictureOf = (e: EventRow) => e.eventPhoto || e.coverImage || undefined;

/** The days to come, soonest first. Something that is live now stands before everything else. */
export function comingUp(events: EventRow[], today: string): EventRow[] {
  return events.filter((e) => e.id && !isOver(e) && (dayOf(e) >= today || isLive(e)))
    .sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || (dayOf(a) + (a.startTime ?? '')).localeCompare(dayOf(b) + (b.startTime ?? '')));
}
export const daysUntil = (day: string, today: string) => Math.round((Date.parse(day) - Date.parse(today)) / 864e5);

type Known = {
  role: 'client' | 'event-coordinator' | 'photographer'; base: string; today: string; events: EventRow[]; books?: Pb[]; received?: Pb[]; requests?: Request[]; albums?: AlbumRow[] | null;
  due?: { count: number; totalAmount: number; firstEvent: string } | null; letters?: number; kyc?: string; walletOff?: boolean; mayUsePhotobooks?: boolean;
};

const RANK: Record<Kind, number> = { live: 0, wallet: 1, pay: 2, request: 3, booking: 4, bookPay: 5, bookLook: 6, bookEdit: 7, deliver: 8, publish: 9, letters: 10, bookSend: 11, proofAgain: 12, proof: 13, archived: 14 };

export function waitingFor(k: Known): Waiting[] {
  const out: Waiting[] = [], photographer = k.role === 'photographer';
  const bookAt = (b: Pb, received: boolean) => (photographer ? `${k.base}/photobooks/${b.id}${received ? '?received=1' : ''}` : `${k.base}/gallery/photobooks/${b.id}`);
  for (const e of k.events) {
    if (!e.id) continue;
    const at = `${k.base}/events/${e.id}`, day = dayOf(e);
    if (isLive(e)) out.push({ kind: 'live', id: e.id, name: e.title ?? '', href: at, picture: pictureOf(e) });
    else if (photographer && isPending(e) && day >= k.today) out.push({ kind: 'booking', id: e.id, name: e.title ?? '', href: at, picture: pictureOf(e), date: day });
    else if (k.role === 'event-coordinator' && e.isPublished === false && !isOver(e) && day >= k.today) out.push({ kind: 'publish', id: e.id, name: e.title ?? '', href: at, picture: pictureOf(e), date: day });
    // Only when the albums could be read, only for the last two months, and never after an album exists: a wrong reminder is worse than none.
    else if (photographer && k.albums && low(e.status) === 'completed' && e.albumDelivered !== true && daysUntil(k.today, day) <= 60 && !k.albums.some((a) => a.eventId === e.id)) out.push({ kind: 'deliver', id: e.id, name: e.title ?? '', href: at, picture: pictureOf(e), date: day });
  }
  if (k.due && k.due.count > 0) out.push({ kind: 'pay', id: 'due', name: k.due.firstEvent, amount: k.due.totalAmount, count: k.due.count });
  for (const r of k.requests ?? []) out.push({ kind: 'request', id: r.candidateId ?? r.eventTitle ?? '', name: r.eventTitle || r.eventType || '', href: `${k.base}/opportunities${r.candidateId ? `?candidate=${r.candidateId}` : ''}`, date: r.eventDate, until: r.responseDeadlineAt ?? undefined });
  for (const b of k.books ?? []) {
    const next = nextAction(b, 'mine', b.mediaCount > 0), kind: Kind | null = next === 'review' ? 'bookLook' : next === 'pay' ? 'bookPay' : next === 'send' ? 'bookSend' : null;
    if (kind) out.push({ kind, id: b.id, name: b.name, href: bookAt(b, false), picture: b.photos[0]?.thumb ?? b.coverImage, count: kind === 'bookPay' ? b.extraPhotosCount : undefined });
  }
  for (const b of k.received ?? []) if (['edit', 'resubmit'].includes(nextAction(b, 'received', true))) out.push({ kind: 'bookEdit', id: b.id, name: b.name, href: bookAt(b, true), picture: b.photos[0]?.thumb ?? b.coverImage });
  if (k.letters) out.push({ kind: 'letters', id: 'letters', name: '', count: k.letters, href: `${k.base}/inbox` });
  if (k.kyc === 'REJECTED') out.push({ kind: 'proofAgain', id: 'proof', name: '' });
  else if (k.kyc !== undefined && k.kyc !== 'APPROVED' && k.kyc !== 'PENDING') out.push({ kind: 'proof', id: 'proof', name: '' });
  if (k.walletOff) out.push({ kind: 'wallet', id: 'wallet', name: '', href: `${k.base}/wallet` });
  return out.sort((a, b) => RANK[a.kind] - RANK[b.kind] || (a.until ?? a.date ?? '').localeCompare(b.until ?? b.date ?? ''));
}
