import { describe, expect, it } from 'vitest';
import { assumedNote, initialNumbers, readingStage, retarget, typicalNumbers, withoutAssumed } from './packageReading';

describe('typical numbers', () => {
  it('differ by session and tier, and a custom title starts from Gold', () => {
    expect(typicalNumbers('OUTDOOR', 'Diamond').durationHours).toBe(10);
    expect(typicalNumbers('STUDIO', 'Diamond').durationHours).toBe(3);
    expect(typicalNumbers('OUTDOOR', null)).toEqual(typicalNumbers('OUTDOOR', 'Gold'));
    expect(typicalNumbers('OUTDOOR', 'Wedding Special')).toEqual(typicalNumbers('OUTDOOR', 'Gold'));
  });

  it('retarget moves untouched fields and keeps typed ones', () => {
    const from = { session: 'OUTDOOR' as const, tier: 'Diamond' };
    const typed = { ...initialNumbers('OUTDOOR', 'Diamond'), includedPhotos: '999' };
    const out = retarget(typed, from, { session: 'STUDIO', tier: 'Diamond' });
    expect(out.durationHours).toBe('3');
    expect(out.includedPhotos).toBe('999');
  });
});

describe('reading wording', () => {
  it('names the guessed numbers in plain words', () => {
    expect(assumedNote([])).toBe('');
    expect(assumedNote(['durationHours', 'deliveryDays'])).toContain('hours and delivery days');
  });

  it('stops flagging a number once it is edited', () => {
    const d = { assumedFields: ['durationHours', 'includedPhotos'] };
    expect(withoutAssumed(d, { durationHours: 5 } as never)).toMatchObject({ assumedFields: ['includedPhotos'] });
    expect(withoutAssumed(d, {} as never)).toEqual({});
  });

  it('gives a stage for every wait', () => {
    expect(readingStage(0)).toBe('Preparing your file');
    expect(readingStage(10)).toBe('Reading your packages');
    expect(readingStage(30)).toContain('Still reading');
    expect(readingStage(60)).toContain('Almost there');
  });
});
