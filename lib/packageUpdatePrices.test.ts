import { describe, it, expect } from 'vitest';
import { buildPackagePayload, withoutExtraPrices } from '../app/lib/packagesApi';

/**
 * Saving a package from the package builder sent extraPhotoPrice 0 and extraVideoPrice 0, which wiped the prices the
 * photographer had set in the profile editor. An update now leaves them out, so the backend keeps the saved ones.
 */
describe('package update payload', () => {
  const input = {
    packageName: 'Gold',
    price: 100000,
    currencyId: 'cur-1',
  } as Parameters<typeof buildPackagePayload>[0];

  it('a create still sends the two prices as 0', () => {
    const p = buildPackagePayload(input);
    expect(p.extraPhotoPrice).toBe(0);
    expect(p.extraVideoPrice).toBe(0);
  });

  it('an update leaves them out and keeps everything else', () => {
    const p = withoutExtraPrices(buildPackagePayload(input));
    expect('extraPhotoPrice' in p).toBe(false);
    expect('extraVideoPrice' in p).toBe(false);
    expect(p.packageName).toBe('Gold');
    expect(p.price).toBe(100000);
  });
});
