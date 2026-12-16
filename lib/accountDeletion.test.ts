import { describe, expect, it } from 'vitest';
import { AREA_LABEL, areaHref, blockersFromRefusal, parseBlockers, type DeletionArea, type DeletionRole } from './accountDeletion';

const wallet = { code: 'WALLET_BALANCE', area: 'wallet', count: 1, message: 'You still have money in your wallet.' };

describe('parseBlockers (ACC-04)', () => {
  it('keeps well-formed blockers and drops what a page could not show', () => {
    expect(parseBlockers([wallet, { ...wallet, message: '' }, { ...wallet, area: 'moon' }, null, 'x'])).toEqual([wallet]);
  });
  it('is empty for anything that is not a list', () => {
    expect(parseBlockers(undefined)).toEqual([]);
    expect(parseBlockers({})).toEqual([]);
  });
});

describe('blockersFromRefusal', () => {
  it('reads the list from a refused deletion and ignores every other body', () => {
    expect(blockersFromRefusal({ errorCode: 'ACCOUNT_DELETE_BLOCKED', blockers: [wallet] })).toEqual([wallet]);
    expect(blockersFromRefusal({ errorCode: 'UNEXPECTED_ERROR' })).toBeNull();
    expect(blockersFromRefusal(null)).toBeNull();
  });
});

describe('areaHref', () => {
  const roles: DeletionRole[] = ['client', 'photographer', 'event-coordinator'];
  const areas = Object.keys(AREA_LABEL) as DeletionArea[];

  it('every role has a page for every area, inside its own part of the dashboard', () => {
    for (const role of roles) {
      for (const area of areas) {
        expect(areaHref(role, area)).toMatch(new RegExp(`^/user/${role}/[a-z-]+$`));
      }
    }
  });
});

describe('areaHref targets', () => {
  it('every link points at a page that exists, so no row in the list is a dead end', async () => {
    const { existsSync } = await import('node:fs');
    const { join } = await import('node:path');
    const roles: DeletionRole[] = ['client', 'photographer', 'event-coordinator'];
    for (const role of roles) {
      for (const area of Object.keys(AREA_LABEL) as DeletionArea[]) {
        const page = join(process.cwd(), 'app', areaHref(role, area).replace(/^\//, ''), 'page.tsx');
        expect(existsSync(page), `${role}/${area} -> ${page}`).toBe(true);
      }
    }
  });
});
