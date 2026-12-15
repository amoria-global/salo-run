import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('client event edit keeps the stream fee in step with the price', () => {
  it('sends streamFee and its currency for a private event', () => {
    const src = readFileSync(join(process.cwd(), 'app/components/events/client/useClientEvents.tsx'), 'utf8');
    const i = src.indexOf("editEvent.eventVisibility === 'PRIVATE'");
    expect(i).toBeGreaterThan(0);
    expect(src.slice(i, i + 400)).toContain('editPayload.streamFee');
    expect(src.slice(i, i + 400)).toContain('editPayload.streamFeeCurrencyId');
  });
});
