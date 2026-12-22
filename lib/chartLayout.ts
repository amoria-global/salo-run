/**
 * Shared layout for the spending and earnings charts. Bars were always 35 wide, so from 14 points on they overlapped,
 * and one point alone divided by zero and drew nothing.
 */
export function barLayout(count: number, width: number, padLeft: number, padRight: number, maxBar = 35) {
  const step = (width - padLeft - padRight) / Math.max(count, 1);
  const barWidth = Math.min(maxBar, step * 0.7);
  return { barWidth, barX: (i: number) => padLeft + step * i + (step - barWidth) / 2 };
}

/** Which axis labels to write so they never run into each other: every one when they fit, else evenly spaced ones. */
export function labelIndexes(count: number, max = 4): number[] {
  const every = Math.max(1, Math.ceil(count / max));
  return Array.from({ length: count }, (_, i) => i).filter((i) => i % every === 0);
}

/** Where a label sits under its point: centred, but the first and last stay inside the chart. */
export function labelStyle(x: number, width: number) {
  const pct = (x / width) * 100;
  return { position: 'absolute' as const, bottom: 0, left: `${pct}%`, whiteSpace: 'nowrap' as const,
    transform: `translateX(${pct < 6 ? '0' : pct > 90 ? '-100%' : '-50%'})` };
}
