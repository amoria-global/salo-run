import { expect, it } from 'vitest';
import { clock } from './clock';
import { validateEventForm } from './eventFormRules';

it('reads an hour the way the server and the lists write it', () => {
  expect(['18:00:00', '18:00', '8:05', '6:00 PM - 10:00 PM', '12:15 AM', '12:00 PM', '09:30:00.000'].map(clock)).toEqual(['18:00', '18:00', '08:05', '18:00', '00:15', '12:00', '09:30']);
  expect([undefined, null, '', 'soon', '25:00', '10:75'].map(clock)).toEqual(['', '', '', '', '', '']);
});
it('lets an event from the server be saved again: its seconds kept every change from being saved', () => {
  const at = (startTime: string) => validateEventForm({ hasCover: true, title: 'A', category: 'Wedding', eventDate: '2027-01-20', startTime, attendance: 'STREAM_ONLY', venueName: '', city: '', wishInvites: true }).startTime;
  expect(at('18:00:00')).toBeTruthy(); expect(at(clock('18:00:00'))).toBeUndefined();
});
