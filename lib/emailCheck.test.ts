import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPlausibleEmail } from './emailCheck';

/**
 * A free album's recipient address was refused whenever it contained the letter s, because three copies of the
 * pattern had lost their backslashes. Addresses with an s are most addresses.
 */
describe('isPlausibleEmail', () => {
  it('accepts ordinary addresses, including ones with the letter s', () => {
    for (const ok of ['james@gmail.com', 'x@yahoo.fr', 'anna@mail.rs', 'jo.smith+albums@example.co.uk', '  padded@example.com  ']) {
      expect(isPlausibleEmail(ok)).toBe(true);
    }
  });

  it('refuses what is plainly not an address', () => {
    for (const bad of ['', '   ', 'no-at-sign', 'a@b', 'a b@example.com', '@example.com', 'a@.com', null, undefined]) {
      expect(isPlausibleEmail(bad as string)).toBe(false);
    }
  });
});

describe('source', () => {
  const ROOT = path.resolve(__dirname, '..');
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules' || name === '.next' || name.startsWith('.')) continue;
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(name) && !/\.test\./.test(name) && !full.endsWith(path.join('lib', 'emailCheck.ts'))) files.push(full);
    }
  };
  walk(path.join(ROOT, 'app'));
  walk(path.join(ROOT, 'lib'));

  it('has no email pattern that excludes the letter s instead of white space', () => {
    const offenders = files.filter((f) => readFileSync(f, 'utf8').includes('[^s@]')).map((f) => path.relative(ROOT, f));
    expect(offenders).toEqual([]);
  });
});
