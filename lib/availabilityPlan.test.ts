import { describe, expect, it } from 'vitest';
import { clockOf, planAvailability } from './availabilityPlan';

const nine = { start: '09:00:00', end: '17:00:00' };
describe('saving working days', () => {
  it('takes a day away that was switched off', () => {
    expect(planAvailability([{ id: 'a', dayOfWeek: 'SUNDAY', startTime: '09:00', endTime: '17:00' }], [{ day: 'Sunday', enabled: false, ...nine }])).toEqual({ remove: ['a'], change: [], add: [] });
  });
  it('writes nothing when nothing changed', () => {
    expect(planAvailability([{ id: 'a', dayOfWeek: 'MONDAY', startTime: { hour: 9, minute: 0 }, endTime: '17:00:00' }], [{ day: 'Monday', enabled: true, ...nine }])).toEqual({ remove: [], change: [], add: [] });
  });
  it('changes the hours of a day in place, adds a new day, and leaves one row of a day that was saved many times', () => {
    const saved = [{ id: 'a', dayOfWeek: 'MONDAY', startTime: '08:00', endTime: '12:00' }, { id: 'b', dayOfWeek: 'TUESDAY', startTime: '07:00', endTime: '17:00' }, { id: 'c', dayOfWeek: 'TUESDAY', startTime: '09:00', endTime: '17:00' }];
    expect(planAvailability(saved, ['Monday', 'Tuesday', 'Friday'].map((day) => ({ day, enabled: true, ...nine })))).toEqual({ remove: ['b'], change: [{ id: 'a', day: 'Monday', ...nine }], add: [{ day: 'Friday', ...nine }] });
  });
  it('reads the clock in every form the server has sent', () => { expect(['9:00', '09:00:00', { hour: 9, minute: 0 }].map((t) => clockOf(t))).toEqual(Array(3).fill('09:00:00')); });
});
