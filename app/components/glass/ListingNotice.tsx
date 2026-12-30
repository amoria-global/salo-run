'use client';

/**
 * Where a published event stands with the public events page. Publishing works as before (link, QR code and wishes are open at
 * once); the card only joins the events page after our team approves it. Owners see the state here, and the reason when staff
 * declined it. Nothing renders for an event that is not published or for an older response without the field.
 */
import { useLanguage } from '@/app/context/LanguageContext';
import { sayFor } from '@/lib/wishes/naming';
import { Chip } from './ui';

export type ListingFields = { isPublished?: boolean; listingStatus?: string | null; listingReviewNote?: string | null; title?: string | null; category?: string | null };

const state = (e: ListingFields): 'PENDING' | 'APPROVED' | 'REJECTED' | null => {
  if (!e || e.isPublished !== true) return null;
  const s = String(e.listingStatus ?? '').toUpperCase();
  return s === 'PENDING' || s === 'APPROVED' || s === 'REJECTED' ? s : null;
};

export function ListingChip({ e }: { e: ListingFields }) {
  const { t } = useLanguage();
  const s = state(e);
  if (!s) return null;
  if (s === 'APPROVED') return <Chip tone="success">{t('On events page')}</Chip>;
  if (s === 'REJECTED') return <Chip tone="error">{t('Not on events page')}</Chip>;
  return <Chip tone="pending">{t('Under review')}</Chip>;
}

export function ListingNote({ e }: { e: ListingFields }) {
  const { t } = useLanguage();
  const s = state(e);
  if (!s || s === 'APPROVED') return null;
  if (s === 'PENDING') {
    return <p className="gpf-help" role="status">{t(sayFor(e)('Our team is checking this event before it shows on the public events page. Its link, QR code and wishes already work.'))}</p>;
  }
  const why = e.listingReviewNote ? ` ${t('Reason')}: ${e.listingReviewNote}` : '';
  return <p className="gpf-help" role="status">{t('Our team did not list this event on the public events page.')}{why} {t(sayFor(e)('Its link, QR code and wishes still work. Unpublish and publish it again to ask for another review.'))}</p>;
}
