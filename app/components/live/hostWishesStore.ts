/**
 * A tiny global switch for the host's "Event wishes" page, so any event card on any page (classic or glass, for the
 * photographer, the client or the coordinator) can open it with one call. HostWishesHost, mounted once in the root
 * layout, renders it.
 */
export type HostWishesTarget = { eventId: string; title: string; /** The kind of event: a wedding has wishes, every other one has moments. */ category?: string | null };

let current: HostWishesTarget | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const openHostWishes = (target: HostWishesTarget) => { current = target; emit(); };
export const closeHostWishes = () => { current = null; emit(); };
export const subscribeHostWishes = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getHostWishes = () => current;
