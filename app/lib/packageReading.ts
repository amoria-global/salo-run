import type { ServiceType } from './packagesApi';

/**
 * Helpers for the packages step: typical starting numbers for a package made by hand, and the plain
 * wording used while a price list is read. Every number stays editable; these are starting points.
 */
export type TypicalNumbers = {
  durationHours: number;
  includedPhotos: number;
  includedVideos: number;
  deliveryDays: number;
};

const OUTDOOR: Record<string, TypicalNumbers> = {
  Diamond: { durationHours: 10, includedPhotos: 500, includedVideos: 2, deliveryDays: 10 },
  Gold: { durationHours: 8, includedPhotos: 350, includedVideos: 1, deliveryDays: 7 },
  Silver: { durationHours: 6, includedPhotos: 250, includedVideos: 1, deliveryDays: 7 },
  Premium: { durationHours: 5, includedPhotos: 200, includedVideos: 0, deliveryDays: 5 },
  Basic: { durationHours: 4, includedPhotos: 120, includedVideos: 0, deliveryDays: 5 },
};

const STUDIO: Record<string, TypicalNumbers> = {
  Diamond: { durationHours: 3, includedPhotos: 80, includedVideos: 1, deliveryDays: 3 },
  Gold: { durationHours: 2, includedPhotos: 50, includedVideos: 0, deliveryDays: 3 },
  Silver: { durationHours: 1, includedPhotos: 30, includedVideos: 0, deliveryDays: 3 },
  Premium: { durationHours: 1, includedPhotos: 20, includedVideos: 0, deliveryDays: 2 },
  Basic: { durationHours: 1, includedPhotos: 10, includedVideos: 0, deliveryDays: 2 },
};

/** A tier that is not one of the five standard names (a custom title) starts from Gold. */
export function typicalNumbers(session: ServiceType, tier: string | null | undefined): TypicalNumbers {
  const table = session === 'STUDIO' ? STUDIO : OUTDOOR;
  return (tier && table[tier]) || table.Gold;
}

export type ManualNumbers = {
  durationHours: string;
  includedPhotos: string;
  includedVideos: string;
  deliveryDays: string;
};

const asText = (n: TypicalNumbers): ManualNumbers => ({
  durationHours: String(n.durationHours),
  includedPhotos: String(n.includedPhotos),
  includedVideos: String(n.includedVideos),
  deliveryDays: String(n.deliveryDays),
});

/**
 * The numbers to show after the session or tier changes. A field follows the new preset only while it
 * still equals the old preset's value, so something the photographer typed is never overwritten.
 */
export function retarget(
  current: ManualNumbers,
  from: { session: ServiceType; tier: string | null },
  to: { session: ServiceType; tier: string | null },
): ManualNumbers {
  const was = asText(typicalNumbers(from.session, from.tier));
  const next = asText(typicalNumbers(to.session, to.tier));
  const keep = (k: keyof ManualNumbers) => (current[k] === was[k] ? next[k] : current[k]);
  return {
    durationHours: keep('durationHours'),
    includedPhotos: keep('includedPhotos'),
    includedVideos: keep('includedVideos'),
    deliveryDays: keep('deliveryDays'),
  };
}

export const initialNumbers = (session: ServiceType, tier: string | null): ManualNumbers =>
  asText(typicalNumbers(session, tier));

const ASSUMED_LABEL: Record<string, string> = {
  durationHours: 'hours',
  includedPhotos: 'photos',
  includedVideos: 'videos',
  deliveryDays: 'delivery days',
};

/** The plain-words warning for numbers the reader filled in itself, or '' when it guessed none. */
export function assumedNote(fields: readonly string[] | null | undefined): string {
  const names = Array.from(new Set((fields ?? []).filter((f) => f in ASSUMED_LABEL).map((f) => ASSUMED_LABEL[f])));
  if (names.length === 0) return '';
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `Your price list did not say the ${list}, so we filled in typical values. Please check them.`;
}

/** Once the photographer edits a number the reader guessed, it is theirs and stops being flagged. */
export function withoutAssumed<T extends { assumedFields?: string[] | null }>(draft: T, patch: Partial<T>): Partial<T> {
  const current = draft.assumedFields ?? [];
  const edited = Object.keys(ASSUMED_LABEL).filter((k) => k in patch);
  if (current.length === 0 || edited.length === 0) return patch;
  return { ...patch, assumedFields: current.filter((f) => !edited.includes(f)) };
}

/** What to say while the reader works, by seconds elapsed, so the wait is never a silent spinner. */
export function readingStage(seconds: number): string {
  if (seconds < 3) return 'Preparing your file';
  if (seconds < 20) return 'Reading your packages';
  if (seconds < 40) return 'Still reading, long price lists take a little longer';
  return 'Almost there, thank you for waiting';
}
