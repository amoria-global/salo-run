'use client';
/**
 * The events of a client or an organizer, as posters. Each shows the one thing to do next; everything else is behind the three dots. The
 * conditions for every action are those of the older cards (useClientEvents, useCoordinatorEvents), and the windows are theirs too.
 */
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ListingNote } from '@/app/components/glass/ListingNotice';
import { friendlyEventStatus, isOpenHybrid, modeOf } from '@/app/components/hybrid/hybridUi';
import { openHostWishes } from '@/app/components/live/hostWishesStore';
import { sayFor } from '@/lib/wishes/naming';
import { useLanguage } from '@/app/context/LanguageContext';
import { canOwnerGoLive } from '@/lib/events/ownerGoLive';
import { Choice, Dots, Find, Nothing, Top, type Deed } from '../kit';
import { Missing, Shape, Sign, named } from '../parts';
import { daysUntil } from '../home/waiting';
import { useAsked } from '../make/Small';
import { useEventWords } from './words';
import './events.css';

/* The two hooks differ in a few names only the older pages know; the older view takes them the same way. */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Ev = any; type Ctl = any;
/* eslint-enable @typescript-eslint/no-explicit-any */
type R = 'client' | 'event-coordinator';
const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export default function MyEvents({ ctl: c, modals, role }: { ctl: Ctl; modals: ReactNode; role: R }) {
  const w = useEventWords(), params = useSearchParams(), begun = useRef(false), [today] = useState(iso);
  // "Edit" on the page of one event leads here with its number; the form opens at once, instead of leaving the person in front of the list.
  useEffect(() => { const id = params?.get('edit'), e = id && !begun.current ? c.events.find((x: Ev) => x.id === id) : null; if (e) { begun.current = true; c.openEditModal(e); } }, [params, c]);
  useAsked('post', '1', () => c.openPostWizard(null)); useAsked('mode', 'select', () => c.setShowBookingModeSelector(true));
  const make = <button type="button" className="ln-btn ln-btn-pink" onClick={() => c.setShowBookingModeSelector(true)}>{w.make}</button>, list = [...c.filteredEvents].sort((a: Ev, b: Ev) => Number((a.date ?? '') < today) - Number((b.date ?? '') < today) || ((a.date ?? '') < today ? (b.date ?? '').localeCompare(a.date ?? '') : (a.date ?? '').localeCompare(b.date ?? '')));
  return (
    <>
      <main className="ln kt ev" data-no-translate=""><div className="ln-in">
        {!c.isLoadingEvents && !c.eventsError && !c.events.length ? <Nothing title={w.none} line={w.noneLine}>{make}<button type="button" className="ln-btn ln-btn-line" onClick={c.getStarted.show}>{w.help}</button></Nothing> : <Top title={w.title} line={w.line}>{make}<button type="button" className="kt-round" onClick={c.getStarted.show} aria-label={w.help} title={w.help}><Sign name="help" size={22} /></button></Top>}
        {c.events.length > 0 && <div className="kt-tools"><Choice value={c.activeTab} onChange={c.setActiveTab} label={w.filter} options={[['all', w.all, c.events.length], ['upcoming', w.upcoming, c.upcomingCount], ['published', w.published, c.publishedCount], ['past', w.past, c.pastCount]]} />{c.events.length > 3 && <Find value={c.searchQuery} onChange={c.setSearchQuery} label={w.search} />}</div>}
        {c.isLoadingEvents ? <div className="posters" role="status">{[0, 1, 2].map((i) => <Shape key={i} h={420} r={14} />)}</div> : c.eventsError ? <Missing say={w.missing} again={w.again} onAgain={() => c.fetchMyEvents()} />
          : c.events.length > 0 && !list.length ? <Nothing title={w.no} line={w.noLine} /> : <ul className="posters">{list.map((e: Ev) => <Poster key={e.id} e={e} c={c} role={role} today={today} />)}</ul>}
      </div></main>
      {modals}
    </>
  );
}

function Poster({ e, c, role, today }: { e: Ev; c: Ctl; role: R; today: string }) {
  const w = useEventWords(), { t, language } = useLanguage(), status = String(e.status).toUpperCase(), name = named(e.title), organizer = role === 'event-coordinator', at = `/user/${role}/events/${e.id}`;
  const published = e.isPublished || status === 'PUBLISHED' || status === 'ONGOING', rejected = e.bookingStatus?.toUpperCase() === 'REJECTED', editable = organizer ? c.isEventEditable(e) : true, over = status === 'COMPLETED' || status === 'CANCELLED';
  const alone = !e.photographerId && modeOf(e.bookingMode) === 'DIRECT' && !['COMPLETED', 'CANCELLED'].includes(status) && (organizer || !rejected);
  const publish = () => {
    if (!organizer) return c.handlePublishClick(e);
    if (!e.coverImage) return c.setNoPhotoEvent(e);
    if (!e.hasPhotographer) return c.setNoPhotographerEvent(e);
    if (e.bookingStatus && !['ACCEPTED', 'UNASSIGNED'].includes(e.bookingStatus.toUpperCase())) return c.setPendingBookingEvent(e);
    return c.setPublishConfirmEvent(e);
  };
  const unpublish = () => (status === 'ONGOING' ? c.setOngoingUnpublishBlock({ title: e.title, photographerName: e.photographerName || null }) : c.setUnpublishConfirmEvent(e));
  const confirming = e.completionStatus === 'PENDING_CUSTOMER_CONFIRMATION';

  // Everything that can be done now, the most pressing first. The first becomes the button, the others go behind the dots.
  const can: (Deed & { hot?: boolean })[] = [
    ...(canOwnerGoLive(e) ? [{ word: t('Go live'), sign: 'live' as const, hot: true, go: () => c.setGoLiveEvent(e) }] : []),
    ...(confirming && e.albumDelivered ? [{ word: t('Confirm completion'), sign: 'check' as const, go: () => { c.setCompletionModalEvent(e); c.setCompletionFeedbackStatus('COMPLETED'); c.setCompletionComment(''); } }] : []),
    ...(isOpenHybrid(e.bookingMode, e.status, e.photographerId) ? [{ word: ['MATCHES_AWAITING_SELECTION', 'CANDIDATES_AVAILABLE'].includes(e.status) ? w.choose : ['HYBRID_TIMEOUT', 'MATCHING_FAILED'].includes(e.status) ? t('Matching ended') : w.answers, sign: 'people' as const, go: () => c.setCandidateModalEvent(e) }] : []),
    ...(rejected ? [{ word: t('Rebook'), sign: 'camera' as const, go: () => c.setRebookEvent(e) }] : []),
    ...(rejected && !organizer ? [{ word: c.convertingHybridId === e.id ? t('Please wait…') : t('Match nearby'), sign: 'people' as const, off: c.convertingHybridId === e.id, go: () => c.openPostWizard(e) }] : []),
    ...(status !== 'COMPLETED' && !published ? [{ word: c.publishingEventId === e.id ? t('Publishing…') : t('Publish'), sign: 'check' as const, off: c.publishingEventId === e.id, go: publish }] : []),
    ...(alone ? [{ word: w.post, sign: 'camera' as const, go: () => c.openPostWizard(e) }] : []),
    ...(status !== 'COMPLETED' && (e.isPublished || status === 'PUBLISHED') ? [{ word: t('QR code'), go: () => c.setQrEvent({ id: e.id, title: e.title, justPublished: false }) }] : []),
  ];
  const [first, ...rest] = can, deeds: (Deed | false)[] = [
    ...rest, !!e.isPublished && { word: t('Share'), go: () => { c.setShareEvent(e); c.setShowShareModal(true); } }, { word: sayFor(e)(w.wishes), go: () => openHostWishes({ eventId: e.id, title: e.title, category: e.category }) },
    editable && { word: t('Edit'), sign: 'pen', go: () => c.openEditModal(e) }, editable && organizer && { word: t('Geo pricing'), go: () => c.setGeoEvent(e) },
    status !== 'COMPLETED' && published && { word: c.unpublishingEventId === e.id ? t('Unpublishing…') : t('Unpublish'), off: c.unpublishingEventId === e.id, go: unpublish },
    c.isEventPausable(e) && { word: t('Pause'), off: c.pausingEventId === e.id, go: () => { c.setPauseEvent(e); c.setShowPauseModal(true); } }, c.isEventResumable(e) && { word: t('Resume'), off: c.resumingEventId === e.id, go: () => c.handleResumeEvent(e.id) },
    c.isEventDeletable(e) && { word: t('Delete'), sign: 'trash', bad: true, go: () => { c.setDeleteEvent(e); c.setShowDeleteModal(true); } },
  ];
  const d = e.date ? new Date(`${String(e.date).slice(0, 10)}T12:00`) : null, away = d ? daysUntil(String(e.date).slice(0, 10), today) : null, time = String(e.time ?? '').replace(/^(\d{1,2}:\d{2}).*$/, '$1'), place = named([e.location?.address, e.location?.city].filter(Boolean)[0]);
  const live = status === 'ONGOING' || status === 'LIVE', tone = live ? 'bad' : over ? undefined : status === 'PAUSED' || rejected ? 'wait' : published ? 'good' : 'blue';

  return (
    <li className="poster" data-over={over || undefined}>
      <Link href={at} className="poster-art" aria-label={`${w.open}: ${name}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {e.coverImage ? <img src={e.coverImage} alt="" loading="lazy" onError={(x) => { x.currentTarget.hidden = true; }} /> : <i aria-hidden="true">{name.slice(0, 1)}</i>}
        {d && <span className="poster-day"><b>{d.getDate()}</b>{d.toLocaleDateString(language, { month: 'short' })}</span>}
        <span className="poster-say"><small>{[e.category && t(e.category), away !== null && !over && (away < 0 ? '' : away === 0 ? w.today : away === 1 ? w.tomorrow : w.inDays(away))].filter(Boolean).join(', ')}</small><b>{name}</b><span>{[time, place].filter(Boolean).join(', ')}</span></span>
      </Link>
      <div className="poster-foot"><p className="kt-state" data-tone={tone}>{t(friendlyEventStatus(e.status))}</p><p>{e.hasPhotographer ? w.by(named(e.photographerName)) : w.nobody}{e.maxGuests > 0 ? `, ${e.guestCount || 0}/${e.maxGuests}` : ''}</p>
        {confirming && !e.albumDelivered && <p className="kt-state" data-tone="wait">{w.waitAlbum}</p>}<ListingNote e={e} />
        <div className="ln-acts">{first ? <button type="button" className={`ln-btn ln-btn-2 ${first.hot ? 'ln-btn-red' : 'ln-btn-navy'}`} disabled={first.off} onClick={first.go}>{first.word}</button> : <Link href={at} className="ln-btn ln-btn-2 ln-btn-line">{w.open}</Link>}<Dots label={w.more(name)} deeds={deeds} /></div></div>
    </li>
  );
}
