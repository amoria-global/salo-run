import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Pb } from '@/lib/photobooks';
import { NAV, bottomNav, type GlassRole } from '@/app/components/glass/nav';
import { BOOK_WORDS } from './books/words';
import { bindingOf, bodyOf, pagesOf } from './books/pages';
import { PASSWORD_WORDS, passwordHas } from './team/NewPassword';
import { SELL_WORDS } from './sell/words';
import { SEARCH_WORDS } from './Search';
import { ANSWER_WORDS } from './plan/answersWords';
import { PLAN_WORDS } from './plan/words';
import { GIVE_WORDS } from './give/words';
import { KEPT_WORDS } from './kept/words';
import { CASE_WORDS } from './deal/caseWords';
import { DEAL_WORDS } from './deal/words';
import { DESIGN_WORDS } from './designs/designs';
import { EVENT_WORDS } from './events/words';
import { HOME_WORDS } from './home/words';
import { comingUp, waitingFor, type EventRow } from './home/waiting';
import { isDrawn, isRoomPath, themeOf } from './look';
import { barOf, isHere, moreOf, type Role } from './rooms';
import { KIT_WORDS } from './kit';
import { WITHDRAW_WORDS } from './money/Withdraw';
import { LIVE_WORDS } from './live/words';
import { SMALL_WORDS } from './make/Small';
import { MAKE_WORDS } from './make/words';
import { ROOM_WORDS } from './live/roomWords';
import { MONEY_WORDS } from './money/words';
import { PEOPLE_WORDS } from './people/words';
import { PAY } from './pay/payCopy';
import { PHOTO_WORDS } from './photos/words';
import { DOOR_WORDS } from './team/NoWay';
import { STEP_WORDS } from './team/Steps';
import { TALK_WORDS } from './talk/words';
import { STUDIO_WORDS } from './you/studioWords';
import { YOU_WORDS } from './you/words';
import { FRAME_WORDS } from './words';

const book = (n: number, more: Partial<Pb> = {}): Pb => ({ id: 'b', name: 'A Book', mediaCount: n, closedByPhotographer: false, sources: [], paymentRequired: false, photos: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, original: true, watermarked: false })), ...more });
const TODAY = '2026-12-30';

describe('the crossing', () => {
  it('is dark like the website unless somebody chose light there or here', () => {
    expect([themeOf(undefined), themeOf('dark'), themeOf('nonsense'), themeOf('light')]).toEqual(['dark', 'dark', 'dark', 'light']);
  });
  it('covers the three dashboards and nothing of the staff', () => {
    expect(['/user/client/home', '/user/event-coordinator', '/user/photographer/events/1'].every(isRoomPath)).toBe(true);
    expect(['/user/admin/wallets', '/user/clients', '/'].some(isRoomPath)).toBe(false);
  });
  it('draws a book in either place it can be opened from', () => {
    expect(['/user/client/gallery/photobooks/9', '/user/photographer/photobooks/9', '/user/event-coordinator/photobooks'].every(isDrawn)).toBe(true);
  });
  it('never lets a visitor choose the look by sending the header', () => {
    expect(readFileSync('proxy.ts', 'utf8')).toMatch(/headers\.delete\(LOOK_HEADER\)/);
  });
  it('comes back to the same page after the session ended, for every role', () => {
    const auth = readFileSync('app/providers/AuthProvider.tsx', 'utf8');
    expect(auth).toMatch(/getLoginUrl\(\{ sessionExpired: true, returnUrl: window\.location\.href \}\)/);
    expect(auth).not.toMatch(/isPhotographer/);
  });
});

describe('the rooms', () => {
  it.each(['photographer', 'client', 'event-coordinator'] as Role[])('leave no page of the older menu behind for %s', (role) => {
    const now = new Set([...barOf(role), ...moreOf(role).flatMap((g) => g.rooms)].map((r) => r.href));
    const before = [...NAV[role as GlassRole].flatMap((g) => g.items), ...bottomNav(role as GlassRole)].map((i) => i.href);
    expect(before.filter((h) => !now.has(h))).toEqual([]);
  });
  it.each(['photographer', 'client', 'event-coordinator'] as Role[])('ask for the same permissions as the older menu for %s', (role) => {
    const now = new Map([...barOf(role), ...moreOf(role).flatMap((g) => g.rooms)].map((r) => [r.href, r.requires?.join()]));
    for (const i of [...NAV[role as GlassRole].flatMap((g) => g.items), ...bottomNav(role as GlassRole)]) expect([i.href, now.get(i.href)]).toEqual([i.href, i.requires?.join()]);
  });
  it('mark one room at a time', () => {
    const at = (path: string, search = '') => [...barOf('client'), ...moreOf('client').flatMap((g) => g.rooms)].filter((r) => isHere(r, path, search)).map((r) => r.word);
    expect(at('/user/client/gallery/photobooks/4')).toEqual(['photobooks']);
    expect(at('/user/client/gallery/albums/4')).toEqual(['photos']);
    expect(at('/user/client/home')).toEqual(['home']);
  });
});

describe('what waits', () => {
  const base = '/user/photographer', done: EventRow = { id: 'e', title: 'A Wedding', date: '2026-12-20', status: 'completed' };
  it('puts money and people who wait for an answer before everything that can wait', () => {
    const list = waitingFor({ role: 'client', base: '/user/client', today: TODAY, events: [], due: { count: 1, totalAmount: 20, firstEvent: 'Gusaba' }, letters: 2, kyc: 'NONE', books: [book(3, { id: '1', status: 'DRAFT' }), book(3, { id: '2', status: 'RESUBMITTED' })] });
    expect(list.map((x) => x.kind)).toEqual(['pay', 'bookLook', 'letters', 'bookSend', 'proof']);
  });
  it('asks the request that ends first, first', () => {
    const list = waitingFor({ role: 'photographer', base, today: TODAY, events: [], requests: [{ candidateId: 'late', eventTitle: 'B', responseDeadlineAt: '2026-12-31T10:00:00Z' }, { candidateId: 'soon', eventTitle: 'A', responseDeadlineAt: '2026-12-30T10:00:00Z' }] });
    expect(list.map((x) => x.id)).toEqual(['soon', 'late']);
  });
  it('reminds of photos to deliver only when it is sure that no album exists', () => {
    const say = (albums: { eventId?: string }[] | null, e = done) => waitingFor({ role: 'photographer', base, today: TODAY, events: [e], albums }).map((x) => x.kind);
    expect(say([])).toEqual(['deliver']);
    expect(say([{ eventId: 'e' }])).toEqual([]);
    expect(say(null)).toEqual([]); // the albums could not be read
    expect(say([], { ...done, date: '2026-09-01' })).toEqual([]);
  });
  it('says nothing about a check that is being looked at, and nothing to somebody without one', () => {
    for (const kyc of ['APPROVED', 'PENDING', undefined]) expect(waitingFor({ role: 'client', base, today: TODAY, events: [], kyc })).toEqual([]);
    expect(waitingFor({ role: 'client', base, today: TODAY, events: [], kyc: 'REJECTED' })[0].kind).toBe('proofAgain');
  });
  it('shows a live event before earlier dates, and nothing that is over', () => {
    const rows: EventRow[] = [{ id: 'b', date: '2027-01-02', status: 'ongoing' }, { id: 'a', date: '2026-12-31' }, { ...done, id: 'c', date: '2027-01-01' }, { id: 'd', eventDate: '2026-12-01' }];
    expect(comingUp(rows, TODAY).map((e) => e.id)).toEqual(['b', 'a']);
  });
});

describe('a photobook', () => {
  it.each([0, 1, 2, 3, 5, 8, 14, 41, 300])('keeps all of %i photos, in order, and closes on paper', (n) => {
    for (const layout of ['grid', 'gallery-wall']) {
      const pages = pagesOf(book(n, { layout })), ids = pages.flatMap((p) => ('photos' in p ? p.photos.map((x) => x.id) : []));
      expect(ids).toEqual(Array.from({ length: n }, (_, i) => `p${i}`));
      expect(pages.length % 2).toBe(0);
      expect([pages[0].kind, pages.at(-1)!.kind]).toEqual(['title', 'end']);
    }
  });
  it('keeps its colour for life', () => expect(bindingOf(book(3))).toEqual(bindingOf(book(3))));
  it('is bound only when the photographer has finished it, and tied while something is to be paid', () => {
    expect(['DRAFT', 'SENT_TO_PHOTOGRAPHER', 'PHOTOGRAPHER_EDITING', 'PENDING_PAYMENT', 'RESUBMITTED', 'COMPLETED'].map((status) => bodyOf({ status }))).toEqual(['bench', 'bench', 'bench', 'tied', 'box', 'box']);
  });
});

/** Every text exists in all three languages, nothing is left in English by accident, and no dash is used as punctuation. */
export function sameShape(name: string, sets: Record<'en' | 'fr' | 'es', unknown>) {
  const walk = (v: unknown, path = ''): [string, string][] => (typeof v === 'string' ? [[path, v]] : typeof v === 'function' ? [[path, 'fn']] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => walk(x, `${path}.${k}`)) : []);
  describe(`the words of ${name}`, () => {
    const en = walk(sets.en);
    it.each(['fr', 'es'] as const)('are complete in %s', (l) => {
      const other = walk(sets[l]);
      expect(other.map(([k]) => k).sort()).toEqual(en.map(([k]) => k).sort());
      expect(other.filter(([, v]) => !v.trim())).toEqual([]);
    });
    it('have no dash as punctuation', () => expect([sets.en, sets.fr, sets.es].flatMap((s) => walk(s)).filter(([, v]) => /[—–]/.test(v))).toEqual([]));
    it('keep the word by hand in every language', () => {
      const pen = (s: unknown) => walk(s).filter(([, v]) => v.includes('{')).map(([k]) => k);
      expect([pen(sets.fr), pen(sets.es)]).toEqual([pen(sets.en), pen(sets.en)]);
    });
  });
}
sameShape('the frame', FRAME_WORDS); sameShape('home', HOME_WORDS); sameShape('the books', BOOK_WORDS); sameShape('photos', PHOTO_WORDS); sameShape('designs', DESIGN_WORDS); sameShape('the contract', DEAL_WORDS); sameShape('cancelling and complaining', CASE_WORDS); sameShape('give', GIVE_WORDS); sameShape('plan', PLAN_WORDS); sameShape('answers', ANSWER_WORDS); sameShape('search', SEARCH_WORDS); sameShape('sell', SELL_WORDS); sameShape('password', PASSWORD_WORDS); sameShape('kept', KEPT_WORDS); sameShape('events', EVENT_WORDS); sameShape('shared parts', KIT_WORDS); sameShape('money', MONEY_WORDS); sameShape('withdrawing', WITHDRAW_WORDS); sameShape('paying', PAY); sameShape('live', LIVE_WORDS); sameShape('making', MAKE_WORDS); sameShape('the small windows', SMALL_WORDS); sameShape('the live room', ROOM_WORDS); sameShape('messages', TALK_WORDS); sameShape('people', PEOPLE_WORDS); sameShape('the stairs', STEP_WORDS); sameShape('you', YOU_WORDS); sameShape('the studio', STUDIO_WORDS); sameShape('a closed door', DOOR_WORDS);

it('ticks off exactly what the server asks of a password', () => {
  const server = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@!#$%^&*=+]).{8,}$/;
  for (const p of ['', 'short1!', 'longenough', 'longenough1', 'longenough1!', '12345678!', 'Umuganura=2026', 'a1? a1? a1?']) expect(passwordHas(p, p).every(Boolean), p).toBe(server.test(p));
  expect(passwordHas('longenough1!', 'longenough1?')[4]).toBe(false);
});
