/**
 * When a booking ends, from its start and the hours of its package. Undefined where the package names no hours: the start used to be sent as
 * the end as well, and since a booking has a contract the contract would say "from 10:00 to 10:00".
 */
export function endOf(start: string, hours: unknown): string | undefined {
  const m = /^(\d{1,2}):(\d{2})/.exec(start ?? ''), h = Number(hours);
  if (!m || !Number.isFinite(h) || h <= 0 || h >= 24) return undefined;
  const all = (Number(m[1]) * 60 + Number(m[2]) + Math.round(h * 60)) % 1440;
  return `${String(Math.floor(all / 60)).padStart(2, '0')}:${String(all % 60).padStart(2, '0')}`;
}
