/**
 * Wishes: short messages or clips viewers leave for an event. Mirrors the backend's EventWishDTO and the mobile app's
 * features/wishes/types.ts, so the two platforms read and write the same shapes.
 */
export type WishVisibility = 'public' | 'private';
export type WishStatus = 'pending' | 'approved' | 'hidden';
export type WishType = 'text' | 'video';

export type Wish = {
  id: string;
  type: WishType;
  authorName: string;
  message: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  /** PROCESSING while the video is being converted to MP4, READY once it is, FAILED if it could not be. */
  videoStatus?: 'PROCESSING' | 'READY' | 'FAILED';
  /** The designed wish card (a picture that already carries the words), when the wish is one. */
  cardUrl?: string;
  /** Whole seconds, when the backend knows it. */
  durationSeconds?: number;
  visibility: WishVisibility;
  status: WishStatus;
  createdAt?: string;
  /** Host views only: when the sender agreed the video may appear on the host's social media pages. Absent if never recorded. */
  consentAt?: string;
  /** Sent from this device, so it can be hidden by its sender. */
  mine: boolean;
};

export type WishPage = { items: Wish[]; page: number; totalPages: number; total: number };

export type FeedState = 'loading' | 'error' | 'ready';
export type LiveTab = 'live' | 'wishes';
export type EventAccess = 'free' | 'ticket';

export const MAX_WISH_TEXT = 500;
export const MAX_WISH_VIDEO_SECONDS = 90;
/**
 * The label of the checkbox right above the send button of a video wish. It must be ticked to send, and the backend
 * stores its own copy of this sentence with the time (EventWishService.VIDEO_CONSENT_TEXT), so keep the two identical.
 */
export const WISH_VIDEO_CONSENT =
  "I agree that my video may be used, or shown together with other footage from this event, on the host's social media pages as one of the event's memories shared with them.";

export const PRIVACY_NOTE_TEXT =
  'You choose before sending. Public wishes appear in the feed once the host approves them. Private wishes are seen only by the host.';
