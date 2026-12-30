/**
 * Where everything is. One list for the bar, the panel, the phone menu and the thumb row, so they can never disagree.
 * Destinations, permissions and the rules of a shared workspace are those of the older menu (components/glass/nav.ts); only their places changed.
 */
import { SELL_PHOTOS_QUERY } from '@/lib/albums/sellPhotos';
import type { FrameWords } from './words';

export type Role = 'photographer' | 'client' | 'event-coordinator';
export type Room = {
  /** The name the workspace rules use (SHARED_WORKSPACE_HIDDEN). */
  key: string;
  word: keyof FrameWords['rooms'];
  href: string;
  requires?: string[];
  /** Other pages that belong to this room. */
  also?: string[];
  count?: 'messages' | 'opportunities';
  /** Only for accounts the server lets host their own events. */
  hosts?: boolean;
};
export type Group = { word: keyof FrameWords['groups']; rooms: Room[] };

const P = '/user/photographer';
export const baseOf = (role: Role) => `/user/${role}`;
export const homeOf = (role: Role) => (role === 'photographer' ? `${P}/dashboard` : `/user/${role}/home`);
export const roleOf = (path: string): Role => (path.startsWith('/user/client') ? 'client' : path.startsWith('/user/event-coordinator') ? 'event-coordinator' : 'photographer');

const pay = ['payments.view'], events = ['events.view'];

/** The five rooms people go to most stand in the bar. */
export function barOf(role: Role): Room[] {
  const b = baseOf(role), home: Room = { key: 'Home', word: 'home', href: homeOf(role) };
  if (role === 'photographer') return [
    home,
    { key: 'Events', word: 'bookings', href: `${b}/events`, requires: events },
    { key: 'Opportunities', word: 'requests', href: `${b}/opportunities`, requires: events, count: 'opportunities' },
    { key: 'Photobooks', word: 'photobooks', href: `${b}/photobooks`, requires: events },
    { key: 'Wallet', word: 'money', href: `${b}/wallet`, requires: pay, also: [`${b}/transaction`, `${b}/all-transactions`, `${b}/payroll-report`] },
  ];
  if (role === 'client') return [
    home,
    { key: 'Gallery', word: 'photos', href: `${b}/gallery` },
    { key: 'My Events', word: 'events', href: `${b}/events`, requires: events },
    { key: 'Photobooks', word: 'photobooks', href: `${b}/photobooks`, also: [`${b}/gallery/photobooks`] },
    { key: 'Payments', word: 'payments', href: `${b}/payments`, requires: pay },
  ];
  return [
    home,
    { key: 'My Events', word: 'events', href: `${b}/events`, requires: events },
    { key: 'Streams', word: 'live', href: `${b}/streams` },
    { key: 'Find a Photographer', word: 'crew', href: `${b}/photographers`, requires: ['bookings.view'] },
    { key: 'Payments', word: 'money', href: `${b}/payments`, requires: pay, also: [`${b}/wallet`] },
  ];
}

/** Everything else, one press further. */
export function moreOf(role: Role): Group[] {
  const b = baseOf(role), host: Room[] = [{ key: 'Hosted', word: 'hosted', href: `${b}/host`, hosts: true }];
  const explore: Room[] = [{ key: 'Saved', word: 'saved', href: `${b}/explore/saved` }, { key: 'My purchases', word: 'purchases', href: `${b}/explore/purchases` }];
  const you: Group = { word: 'you', rooms: [
    { key: 'Inbox', word: 'messages', href: `${b}/inbox`, requires: ['messages.view'], count: 'messages' },
    { key: 'Notifications', word: 'news', href: `${b}/notifications` },
    { key: 'Profile', word: 'profile', href: `${b}/profile` },
    { key: 'Preferences', word: 'preferences', href: `${b}/preferences`, requires: ['settings.manage'] },
  ] };
  if (role === 'photographer') return [
    { word: 'work', rooms: [
      { key: 'Clients', word: 'clients', href: `${b}/clients`, requires: ['bookings.view'] },
      { key: 'Packages', word: 'packages', href: `${b}/profile?tab=packages` },
      { key: 'Sell photos', word: 'sell', href: `${b}/events?${SELL_PHOTOS_QUERY}`, requires: events },
      { key: 'Collaborate', word: 'team', href: `${b}/collaborate` },
      ...host,
    ] },
    { word: 'money', rooms: [
      { key: 'Transactions', word: 'transactions', href: `${b}/transaction`, requires: pay },
      { key: 'Transactions', word: 'all', href: `${b}/all-transactions`, requires: pay },
      { key: 'Transactions', word: 'payroll', href: `${b}/payroll-report`, requires: pay },
      { key: 'Donate', word: 'donate', href: `${b}/donate` },
    ] },
    { word: 'kept', rooms: explore }, you,
  ];
  const wallet: Room = { key: 'Wallet', word: 'wallet', href: `${b}/wallet`, requires: pay }, donate: Room = { key: 'Donate', word: 'donate', href: `${b}/donate` };
  const post: Room = { key: 'Post My Event', word: 'post', href: `${b}/events?post=1`, requires: events };
  if (role === 'client') return [
    { word: 'plan', rooms: [{ key: 'Find a Photographer', word: 'photographers', href: `${b}/photographers`, requires: ['bookings.view'] }, post, { key: 'Streams', word: 'live', href: `${b}/streams` }, ...host] },
    { word: 'kept', rooms: explore },
    { word: 'money', rooms: [wallet, { key: 'Transactions', word: 'transactions', href: `${b}/transactions`, requires: pay }, donate] }, you,
  ];
  return [
    { word: 'plan', rooms: [post, ...host] },
    { word: 'kept', rooms: [{ key: 'Gallery', word: 'photos', href: `${b}/gallery` }, { key: 'Photobooks', word: 'photobooks', href: `${b}/photobooks`, also: [`${b}/gallery/photobooks`] }, ...explore] },
    { word: 'money', rooms: [wallet, donate] }, you,
  ];
}

/** What the thumb reaches on a phone: two rooms, the one thing people come to do, messages, and the menu. */
export function thumbOf(role: Role): { rooms: Room[]; act: { word: keyof FrameWords['acts']; href: string } } {
  const bar = barOf(role), b = baseOf(role), messages = moreOf(role).at(-1)!.rooms[0];
  return {
    rooms: [bar[0], bar[1], messages],
    act: role === 'photographer' ? { word: 'add', href: `${b}/events?${SELL_PHOTOS_QUERY}` } : role === 'client' ? { word: 'book', href: `${b}/photographers` } : { word: 'golive', href: `${b}/host?new=1` },
  };
}

/** Whether a room is where the person is. An address with a question mark counts only with it. */
export function isHere(room: Room, path: string, search: string): boolean {
  const [own, query] = room.href.split('?'), inside = (p: string) => path === p || path.startsWith(`${p}/`);
  if (room.also?.some(inside)) return true;
  if (query) return path === own && new URLSearchParams(search).toString().includes(query);
  return room.word === 'home' ? path === own : inside(own) && !(room.word === 'photos' && path.includes('/gallery/photobooks'));
}
