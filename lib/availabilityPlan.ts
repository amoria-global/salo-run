/**
 * What has to happen on the server so that its working days are the ones on the screen. Saving used to add every day again and never took a
 * switched-off day away, so a photographer stayed bookable on it.
 */
export type ServerTime = string | { hour: number; minute: number };
export type SavedDay = { id?: string; dayOfWeek: string; startTime: ServerTime; endTime: ServerTime };
export type WantedDay = { day: string; enabled: boolean; start: string; end: string };
export type AvailabilityPlan = { remove: string[]; change: { id: string; day: string; start: string; end: string }[]; add: { day: string; start: string; end: string }[] };

const two = (n: number) => String(n).padStart(2, '0');
/** "9:00", "09:00:00" and { hour: 9, minute: 0 } are the same moment. */
export const clockOf = (t: ServerTime): string => { const [h, m] = typeof t === 'string' ? t.split(':').map(Number) : [t.hour, t.minute]; return `${two(h || 0)}:${two(m || 0)}:00`; };

export function planAvailability(saved: SavedDay[], wanted: WantedDay[]): AvailabilityPlan {
  const plan: AvailabilityPlan = { remove: [], change: [], add: [] };
  for (const { day, enabled, start, end } of wanted) {
    const rows = saved.filter((r) => r.id && r.dayOfWeek.toUpperCase() === day.toUpperCase());
    const keep = enabled ? rows.find((r) => clockOf(r.startTime) === start && clockOf(r.endTime) === end) ?? rows[0] : undefined;
    // Older saves left the same day several times; one row a day is enough.
    plan.remove.push(...rows.filter((r) => r !== keep).map((r) => r.id!));
    if (!enabled) continue;
    if (!keep) plan.add.push({ day, start, end });
    else if (clockOf(keep.startTime) !== start || clockOf(keep.endTime) !== end) plan.change.push({ id: keep.id!, day, start, end });
  }
  return plan;
}
