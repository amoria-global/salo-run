/**
 * Why an account cannot be deleted yet (ACC-04, ACC-05). The backend lists every reason with an `area`; each area is a page
 * where the person can finish the step, so the list doubles as a to-do with a link per line. It comes from
 * `GET /customer/profile/deletion-check` before the person confirms, and in the 409 body of `DELETE /customer/profile`
 * if something changed in between. Same contract the mobile app reads.
 */
export type DeletionRole = 'client' | 'photographer' | 'event-coordinator';
export type DeletionArea = 'wallet' | 'bookings' | 'payments' | 'events';

export type DeletionBlocker = { code: string; area: DeletionArea; count: number; message: string };

const AREAS = new Set<string>(['wallet', 'bookings', 'payments', 'events']);

/** Where each area is fixed, per role. A role without a page of its own sends the person to the closest one. */
const ROUTES: Record<DeletionRole, Record<DeletionArea, string>> = {
  client: {
    wallet: '/user/client/wallet',
    bookings: '/user/client/bookings',
    payments: '/user/client/payments',
    events: '/user/client/events',
  },
  photographer: {
    wallet: '/user/photographer/wallet',
    bookings: '/user/photographer/events',
    payments: '/user/photographer/wallet',
    events: '/user/photographer/events',
  },
  'event-coordinator': {
    wallet: '/user/event-coordinator/wallet',
    bookings: '/user/event-coordinator/events',
    payments: '/user/event-coordinator/payments',
    events: '/user/event-coordinator/events',
  },
};

export const AREA_LABEL: Record<DeletionArea, string> = {
  wallet: 'Open wallet',
  bookings: 'Open bookings',
  payments: 'Open payments',
  events: 'Open events',
};

export function areaHref(role: DeletionRole, area: DeletionArea): string {
  return ROUTES[role][area];
}

/** Keeps only well-formed entries, so a malformed or newer-than-the-page answer never shows a broken row. */
export function parseBlockers(raw: unknown): DeletionBlocker[] {
  if (!Array.isArray(raw)) return [];
  const out: DeletionBlocker[] = [];
  for (const item of raw) {
    const b = item as Partial<DeletionBlocker> | null;
    if (!b || typeof b.code !== 'string' || typeof b.message !== 'string' || !b.message) continue;
    if (typeof b.area !== 'string' || !AREAS.has(b.area)) continue;
    out.push({ code: b.code, area: b.area as DeletionArea, count: Number(b.count) || 0, message: b.message });
  }
  return out;
}

/** The blockers in a refused deletion's body, or null when the body is anything else. */
export function blockersFromRefusal(body: unknown): DeletionBlocker[] | null {
  const b = body as { errorCode?: unknown; blockers?: unknown } | null;
  if (!b || b.errorCode !== 'ACCOUNT_DELETE_BLOCKED') return null;
  return parseBlockers(b.blockers);
}
