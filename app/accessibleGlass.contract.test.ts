import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('app/glass-polish.css', 'utf8');
const theme = readFileSync('app/glass.css', 'utf8');

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('readable and usable without a mouse', () => {
  it('keyboard focus always shows, also where a component switched its outline off inline', () => {
    expect(css).toMatch(/:is\(input, select, textarea, button, a, summary[^{]*:focus-visible \{\s*outline: 2px solid [^;]*!important;/);
  });

  it('pink text uses the darker pink, which is readable on white', () => {
    expect(css).toContain('color: var(--g-accent-text) !important;');
    const light = /--g-accent-text:\s*(#[0-9a-fA-F]{6})/.exec(theme)![1];
    expect(contrast(light, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#F20C8F', '#ffffff')).toBeLessThan(4.5);
  });
});
