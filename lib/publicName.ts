/**
 * The name other people see for a photographer, matching the backend's PublicName rule: a photographer with a username
 * shows the username (like an Instagram handle); the real first and last name stay on the profile page only. A
 * photographer without a username falls back to the real name, so a card never reads blank.
 */
export type NamedPerson = {
  displayName?: string | null;
  preferredUsername?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  /** The real full name the backend sends for the profile page. */
  fullName?: string | null;
};

const clean = (v?: string | null) => (v ?? '').trim();

export function realName(p: NamedPerson | null | undefined): string {
  if (!p) return '';
  return clean(p.fullName) || `${clean(p.firstName)} ${clean(p.lastName)}`.trim();
}

/** The name to show on cards, lists, chats and bookings. */
export function displayName(p: NamedPerson | null | undefined, fallback = ''): string {
  if (!p) return fallback;
  return clean(p.displayName) || clean(p.preferredUsername) || `${clean(p.firstName)} ${clean(p.lastName)}`.trim() || fallback;
}

/** The real name for the profile page, only when it differs from what is already shown as the name. */
export function realNameBelowUsername(p: NamedPerson | null | undefined): string {
  const real = realName(p);
  return real && real.toLowerCase() !== displayName(p).toLowerCase() ? real : '';
}

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 40;

/** Same rules as the backend, so the form says what is wrong before the request. Null when acceptable. */
export function usernameProblem(raw: string): string | null {
  const u = raw.trim().replace(/\s+/g, ' ');
  if (!u) return 'Choose a username.';
  if (u.length < USERNAME_MIN) return `Your username needs at least ${USERNAME_MIN} characters.`;
  if (u.length > USERNAME_MAX) return `Your username can be at most ${USERNAME_MAX} characters.`;
  if (!/^[\p{L}\p{N}][\p{L}\p{N} ._'&-]*$/u.test(u)) return "Use letters, numbers, spaces and . _ - ' & only, and start with a letter or number.";
  if (/@|http|www\./i.test(u)) return 'A username cannot be an email address or a link.';
  return null;
}
