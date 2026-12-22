import { execSync } from 'node:child_process';
import { beforeEach, describe, expect, it } from 'vitest';
import { clientAlbumLink } from './useClientGallery';

describe('sharing a client album', () => {
  beforeEach(() => { process.env.NEXT_PUBLIC_LANDING_URL = 'https://connekyt.com'; });

  it('opens the album with its code on our own site', () => {
    expect(clientAlbumLink({ shareCode: 'AB 12' })).toBe('https://connekyt.com/user/find-my-photos?code=AB%2012');
  });
  it('gives nothing to share when the album has no code', () => {
    expect(clientAlbumLink({ shareCode: null })).toBe('');
  });
  it('no lookalike of our domain is used anywhere', () => {
    let hits = '';
    try { hits = execSync('git grep -nIE "https?://(www\\.)?connekt\\." -- app lib', { encoding: 'utf8' }); } catch { /* none found */ }
    expect(hits.split('\n').filter((l) => l && !l.includes('albumShare.test'))).toEqual([]);
  });
});
