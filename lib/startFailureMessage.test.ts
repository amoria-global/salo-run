import { describe, it, expect } from 'vitest';
import { startFailureMessage } from './xentripay';

describe('startFailureMessage', () => {
  it('gives a blocked region, an unknown location and a missing price their own sentences', () => {
    expect(startFailureMessage({ errorCode: 'REGION_BLOCKED', message: 'raw' }, 'x')).toBe("This isn't available in your region.");
    expect(startFailureMessage({ errorCode: 'LOCATION_UNKNOWN' }, 'x')).toContain('confirm your location');
    expect(startFailureMessage({ code: 'PRICE_UNAVAILABLE' }, 'x')).toContain('price');
  });
  it('falls back to the sanitised message otherwise', () => {
    expect(startFailureMessage({ message: '' }, 'fallback')).toBe('fallback');
    expect(startFailureMessage(null, 'fallback')).toBe('fallback');
  });
});
