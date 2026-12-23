import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const src = readFileSync('app/components/WithdrawModal.tsx', 'utf8').replace(/\r\n/g, '\n');

describe('withdrawing on a weak connection', () => {
  it('a failed load is told apart from having no saved account, and can be tried again', () => {
    expect(src).toContain("if (result?.action !== 1) throw new Error('accounts not loaded');");
    expect(src.indexOf(') : accountsFailed ? (')).toBeGreaterThan(0);
    expect(src.indexOf(') : accountsFailed ? (')).toBeLessThan(src.indexOf(') : accounts.length === 0 ? ('));
    expect(src).toContain('[isOpen, apiNamespace, reload]');
  });

  it('a balance that did not load is not shown as zero', () => {
    expect(src).toContain("{balanceFailed ? 'Not loaded' : fmtFromRwf(totalBalanceRwf)}");
  });
});

describe('dead ends', () => {
  it('the donation page opens beside the checkout, and no button only says "coming soon"', () => {
    const uses = (what: string) => execSync(`git grep -lF "${what}" -- app || true`, { encoding: 'utf8' }).split('\n').filter((f) => f && !f.includes('.test.'));
    expect(uses("router.push('/user/donations')")).toEqual([]);
    expect(uses('functionality coming soon')).toEqual([]);
    expect(uses('QR Code feature coming soon')).toEqual([]);
  });

  it('old ownership notices still open', () => {
    expect(readFileSync('app/user/photographer/gallery/page.tsx', 'utf8')).toContain('/user/photographer/events?tab=content');
  });
});
