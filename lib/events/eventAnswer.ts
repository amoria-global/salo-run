/**
 * One event as the server sends it (EventResponseDTO): the picture is eventPhoto, the place is one line of text, the photographer is a
 * person with a first and a last name, tags are one text with commas. The page of one event asked for other names, so it showed no
 * picture and no place, and said "No photographer assigned yet" to somebody who had booked one. Older names still count when present.
 */
type Raw = Record<string, unknown>;
const text = (...all: unknown[]) => all.find((x): x is string => typeof x === 'string' && x.trim() !== '')?.trim() ?? '';
const nameOf = (x: unknown) => (typeof x === 'object' && x ? text((x as Raw).name) : text(x));

export function readEventAnswer(data: Raw) {
  const who = (typeof data.photographer === 'object' && data.photographer ? data.photographer : {}) as Raw, booking = (typeof data.booking === 'object' && data.booking ? data.booking : {}) as Raw;
  const parts = text(data.location).split(',').map((s) => s.trim()).filter(Boolean), four = parts.length >= 4;
  const raw = text(data.eventStatus, data.status, 'UPCOMING').toUpperCase();
  return {
    picture: text(data.eventPhoto, data.bannerImage, data.bannerImageUrl, data.coverImage),
    address: text(data.address, data.venueName, data.venue) || (four ? `${parts[0]}, ${parts[1]}` : parts[0] ?? ''),
    city: text(data.city) || (four ? parts[2] : parts[1] ?? ''),
    country: text(data.country) || (four ? parts[3] : parts[2] ?? ''),
    photographerId: text(data.photographerId, who.id) || null,
    photographerName: text(data.photographerName, who.displayName, who.name) || [text(who.firstName), text(who.lastName)].filter(Boolean).join(' ') || null,
    photographerImage: text(data.photographerImage, who.profilePicture, who.profileImage) || null,
    organizer: text(data.eventOrganizer, data.organizer, data.organizerName),
    category: nameOf(data.eventCategory) || nameOf(data.category),
    kind: nameOf(data.eventType) || nameOf(data.type),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : text(data.eventTags).split(',').map((t) => t.trim()).filter(Boolean),
    bookingStatus: text(data.bookingStatus, booking.status) || null,
    /** As the list reads it: an event that is published and still to come is PUBLISHED, so that it can be unpublished and has its QR code. */
    status: data.isPublished === true && raw === 'UPCOMING' ? 'PUBLISHED' : raw,
  };
}
