/**
 * A recipient address is plausible when it has text, one @ and a dot after it, with no white space. This is a typo
 * check, not proof the mailbox exists. The dashboard had three copies of this pattern with the backslashes missing,
 * so [^s@] excluded the letter s instead of white space and any address with an s (james@gmail.com) was refused.
 */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isPlausibleEmail(value: string | null | undefined): boolean {
  return EMAIL_RE.test((value ?? '').trim());
}
