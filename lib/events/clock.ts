/**
 * The hour of an event as a time field wants it, "18:00". The server sends "18:00:00", and after a change the list holds what people read,
 * "6:00 PM - 10:00 PM": the first of the two is when it begins. Anything else is no hour.
 */
export function clock(raw: string | null | undefined): string {
  const m = /^\s*(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?\s*([AP]M)?/i.exec(raw ?? '');
  if (!m) return '';
  const half = m[3]?.toUpperCase(), h = (Number(m[1]) % (half ? 12 : 24)) + (half === 'PM' ? 12 : 0);
  return Number(m[2]) > 59 || Number(m[1]) > 24 ? '' : `${String(h).padStart(2, '0')}:${m[2]}`;
}
