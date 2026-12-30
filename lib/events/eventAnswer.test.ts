import { describe, expect, it } from 'vitest';
import { readEventAnswer } from './eventAnswer';

describe('one event, as the server sends it', () => {
  const sent = { eventPhoto: '/uploads/a.jpg', location: 'BK Arena, Kimihurura, Kigali, Rwanda', photographer: { id: 'p', firstName: 'Lume', lastName: 'Creatives', profilePicture: '/uploads/p.jpg' }, eventOrganizer: 'Eric', eventCategory: { name: 'Concert' }, eventTags: 'jazz, kigali', eventStatus: 'UPCOMING', isPublished: true };
  it('has its picture, its place and the photographer who is booked', () => {
    expect(readEventAnswer(sent)).toMatchObject({ picture: '/uploads/a.jpg', address: 'BK Arena, Kimihurura', city: 'Kigali', country: 'Rwanda', photographerId: 'p', photographerName: 'Lume Creatives', photographerImage: '/uploads/p.jpg', organizer: 'Eric', category: 'Concert', tags: ['jazz', 'kigali'] });
  });
  it('is published when the owner has published it, and otherwise what the server says', () => {
    expect(readEventAnswer(sent).status).toBe('PUBLISHED');
    expect(readEventAnswer({ ...sent, isPublished: false }).status).toBe('UPCOMING');
    expect(readEventAnswer({ ...sent, eventStatus: 'PAUSED' }).status).toBe('PAUSED');
    expect(readEventAnswer({ ...sent, eventStatus: 'COMPLETED' }).status).toBe('COMPLETED');
  });
  it('says nobody only when nobody is there', () => {
    expect(readEventAnswer({ location: 'Rebero, Kigali' })).toMatchObject({ photographerName: null, address: 'Rebero', city: 'Kigali', country: '' });
  });
});
