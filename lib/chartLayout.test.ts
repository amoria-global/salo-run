import { describe, expect, it } from 'vitest';
import { barLayout, labelIndexes, labelStyle } from './chartLayout';

describe('chart layout', () => {
  it('draws one bar, and never lets bars overlap or leave the chart', () => {
    for (const n of [1, 2, 7, 14, 31, 60]) {
      const { barWidth, barX } = barLayout(n, 500, 10, 10);
      expect(barWidth).toBeGreaterThan(0);
      expect(Number.isFinite(barX(0))).toBe(true);
      expect(barX(0)).toBeGreaterThanOrEqual(10);
      expect(barX(n - 1) + barWidth).toBeLessThanOrEqual(490.001);
      if (n > 1) expect(barX(1)).toBeGreaterThanOrEqual(barX(0) + barWidth);
    }
  });
  it('writes at most four labels', () => {
    expect(labelIndexes(4)).toEqual([0, 1, 2, 3]);
    for (const n of [7, 13, 31, 60]) expect(labelIndexes(n).length).toBeLessThanOrEqual(4);
  });
  it('keeps the first and last label inside', () => {
    expect(labelStyle(10, 500).transform).toBe('translateX(0)');
    expect(labelStyle(490, 500).transform).toBe('translateX(-100%)');
    expect(labelStyle(250, 500).transform).toBe('translateX(-50%)');
  });
});
