import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isPackageSettingLine } from '../app/lib/packagesApi';

/**
 * A package's add-ons and policies are stored as feature rows. The profile editor sent only the selectable features on
 * save, and the server replaces all feature rows, so saving a package deleted the add-ons and policies.
 */
describe('package setting lines', () => {
  it('recognises add-on and policy rows', () => {
    expect(isPackageSettingLine('Add-on: Drone (+50,000 RWF)')).toBe(true);
    expect(isPackageSettingLine('Delivery Policy: 7 days')).toBe(true);
    expect(isPackageSettingLine('Policy: No refunds')).toBe(true);
    expect(isPackageSettingLine('Printed photo album')).toBe(false);
    expect(isPackageSettingLine(undefined)).toBe(false);
  });

  it('the profile editor keeps them when it saves', () => {
    const src = readFileSync(join(process.cwd(), 'app/components/profile/usePhotographerProfile.tsx'), 'utf8');
    expect(src).toContain('|| isPackageSettingLine(f.featureName)');
  });
});
