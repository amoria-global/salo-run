'use client';
/**
 * A photographer's work: shoots, albums, and what is for sale. All rules, calls and windows are those of usePhotographerEvents. Requests
 * and photobooks have rooms of their own in the bar; an older link to them inside this page leads there.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { EmptyResult, EventsCalendar } from '@/app/components/events/EventsBrowser';
import type { Album, PhotographerEventsController } from '@/app/components/events/photographer/usePhotographerEvents';
import { ListingNote } from '@/app/components/glass/ListingNotice';
import { openHostWishes } from '@/app/components/live/hostWishesStore';
import { sayFor } from '@/lib/wishes/naming';
import { useLanguage } from '@/app/context/LanguageContext';
import Sell from '../sell/Sell';
import { dateChipLabel, dayFilter, type StatusKey } from '@/lib/events/eventsFilter';
import { notVisibleBadge } from '@/lib/albums/sellPhotos';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Choice, Dots, Find, Nothing, Top, type Deed } from '../kit';
import { Sign, named } from '../parts';
import { useFrame } from '../Frame';
import Pile from '../photos/Pile';
import { useEventWords } from './words';
import { useAsked } from '../make/Small';
import './events.css';

type Ctl = PhotographerEventsController;
type Side = 'events' | 'opportunities' | 'albums' | 'photobooks' | 'content';

export default function StudioEvents({ ctl: c, modals }: { ctl: Ctl; modals: ReactNode }) {
  const w = useEventWords(), side = c.activeTab as Side, { canHost } = useFrame(), sides: Side[] = ['events', 'albums', 'content'];
  // Requests and photobooks have pages of their own; older links still name them as a tab of this one.
  const router = useRouter(), moved = side === 'opportunities' || side === 'photobooks';
  useEffect(() => {
    if (!moved) return;
    const rest = new URLSearchParams(window.location.search); rest.delete('tab');
    c.setActiveTab('events'); router.replace(`/user/photographer/${side}${rest.size ? `?${rest}` : ''}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moved]);
  useAsked('sell', '1', c.handleSellPhotos);
  if (moved) return null;
  return (
    <>
      <main className="ln kt ev" data-no-translate=""><div className="ln-in">
        <Top title={w.studioTitle} line={w.studioLine}>
          {c.canCreateEvents && (side === 'albums' ? <button type="button" className="ln-btn ln-btn-pink" onClick={() => c.handleOpenCreateAlbum()}>{w.newAlbum}</button> : <button type="button" className="ln-btn ln-btn-pink" onClick={c.handleSellPhotos}>{w.sell}</button>)}
          {canHost && <Link href="/user/photographer/host?new=1" className="ln-btn ln-btn-line">{w.stream}</Link>}
          <button type="button" className="kt-round" onClick={c.getStarted.show} aria-label={w.help} title={w.help}><Sign name="help" size={22} /></button></Top>
        <div className="kt-tools"><Choice<Side> value={side} onChange={c.setActiveTab as (s: Side) => void} label={w.side} options={sides.map((s) => [s, w.sides[s]])} /></div>
        {side === 'events' && <Shoots c={c} />}{side === 'albums' && <Albums c={c} />}{side === 'content' && <Sell openSignal={c.contentCreateSignal} currencies={c.currencies as never} defaultCurrencyId={c.paidAlbumCurrencyId} />}
      </div></main>
      {modals}
    </>
  );
}

function Shoots({ c }: { c: Ctl }) {
  const w = useEventWords(), cal = c.eventsLayout === 'calendar';
  if (!c.events.length) return <Nothing title={w.shoots0} line={w.shoots0Line} />;
  return (
    <>
      <div className="kt-tools"><div><Choice<'all' | StatusKey> value={c.eventFilter} onChange={c.setEventFilter} label={w.filter} options={[['all', w.all, c.eventCounts.all], ['upcoming', w.groups.upcoming, c.eventCounts.upcoming], ['ongoing', w.groups.ongoing, c.eventCounts.ongoing], ['completed', w.groups.completed, c.eventCounts.completed]]} /><button type="button" className="ln-chip" aria-pressed={cal} onClick={() => c.setEventsLayout(cal ? 'list' : 'calendar')}>{w.calendar}</button>{c.eventDate && <button type="button" className="ln-chip" onClick={() => c.setEventDate(null)}>{dateChipLabel(c.eventDate)}: {w.anyDay}</button>}</div><Find value={c.eventSearch} onChange={c.setEventSearch} label={w.findShoot} /></div>
      {cal && <div className="ev-cal"><EventsCalendar events={c.eventItems} date={c.eventDate} onSelect={c.setEventDate} mode={c.calMode} onMode={c.setCalMode} /></div>}
      {!c.visibleItems.length ? <EmptyResult info={c.emptyHelp} canShowAll={!!c.eventDate || c.eventFilter !== 'all' || !!c.eventSearch} showAllLabel={c.eventDate ? 'Show all dates' : 'Show all events'} onShowAll={() => { if (c.eventDate) c.setEventDate(null); else { c.setEventFilter('all'); c.setEventSearch(''); } }} onJump={() => c.emptyHelp.nextDay && c.setEventDate(dayFilter(c.emptyHelp.nextDay))} />
        : (['ongoing', 'upcoming', 'completed'] as const).filter((k) => c.groupedItems[k].length).map((k) => <section key={k} aria-labelledby={`ev-${k}`}><h2 id={`ev-${k}`} className="kt-h">{w.groups[k]}</h2><ul className="shoots">{c.groupedItems[k].map((item) => <Shoot key={item.src.id} c={c} e={item.src} />)}</ul></section>)}
    </>
  );
}

function Shoot({ c, e }: { c: Ctl; e: Ctl['events'][number] }) {
  const w = useEventWords(), { t, language } = useLanguage(), booking = e.bookingStatus?.toUpperCase(), asked = booking === 'PENDING', taken = booking === 'ACCEPTED', ready = e.status === 'completed' || taken, name = named(e.title), d = e.date ? new Date(`${e.date.slice(0, 10)}T12:00`) : null, album = c.eventHasAlbum(e.id);
  const add = () => { if (!e.isPublished) { c.setSelectedEvent(e); c.setShowUnpublishedModal(true); } else c.handleOpenCreateAlbum(e.id); };
  const stream = () => { c.setSelectedEvent(e); if (!e.isPublished && e.streamStatus !== 'stopped') c.setShowUnpublishedModal(true); else c.setShowStreamPreview(true); };
  const streams = e.hasLiveStream && (e.status === 'upcoming' || e.status === 'ongoing'), adds = c.canCreateEvents && ready && c.canCreateAlbumForEvent(e.id);
  const main: Deed | null = asked ? null : e.status === 'ongoing' && streams ? { word: w.stream, go: stream } : e.status === 'completed' && adds ? { word: w.deliver, go: add } : streams ? { word: w.stream, go: stream } : adds ? { word: w.deliver, go: add } : null;
  return (
    <li className="shoot" data-asked={asked || undefined} data-live={e.status === 'ongoing' || undefined}>
      <Link href={`/user/photographer/events/${e.id}`} className="shoot-open" aria-label={`${w.open}: ${name}`}>
        <span className="tix-day"><b>{d?.getDate() ?? '?'}</b>{d?.toLocaleDateString(language, { month: 'short' })}</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="shoot-pic">{e.coverImage && <img src={e.coverImage} alt="" loading="lazy" onError={(x) => { x.currentTarget.hidden = true; }} />}</span>
        <span className="shoot-say"><b>{name}</b><small>{[e.startTime && c.formatTime(e.startTime), named(e.location.address || e.location.city)].filter(Boolean).join(', ')}</small><small>{[e.clientName && w.for(named(e.clientName)), e.packageName && named(e.packageName)].filter(Boolean).join(', ')}</small>
          {asked ? <em data-tone="wait">{w.waiting}</em> : album.sent && !c.canCreateAlbumForEvent(e.id) && ready ? <em data-tone="good">{w.sent}</em> : null}</span></Link>
      <ListingNote e={e} />
      <div className="ln-acts">
        {asked ? <><button type="button" className="ln-btn ln-btn-2 ln-btn-pink" onClick={() => c.openBookingAction(e, 'accept')}>{w.accept}</button><button type="button" className="ln-btn ln-btn-2 ln-btn-line" onClick={() => c.openBookingAction(e, 'decline')}>{w.decline}</button></> : main && <button type="button" className={`ln-btn ln-btn-2 ${e.status === 'ongoing' ? 'ln-btn-red' : 'ln-btn-navy'}`} onClick={main.go}>{main.word}</button>}
        {!asked && <Dots label={w.more(name)} deeds={[streams && main?.word !== w.stream && { word: w.stream, sign: 'live', go: stream }, adds && main?.word !== w.deliver && { word: w.deliver, sign: 'plus', go: add }, { word: sayFor({ title: e.title, category: e.eventType })(w.wishes), go: () => openHostWishes({ eventId: e.id, title: e.title, category: e.eventType }) }, e.isPublished && taken && { word: t('QR code'), go: () => c.setQrEvent({ id: e.id, title: e.title }) }, e.hasLiveStream && e.status === 'ongoing' && { word: w.finish, sign: 'check', go: () => c.setMarkCompleteTarget(e) }, c.canDismissEvent(e) && { word: w.dismiss, sign: 'cross', go: () => { c.setEventToDismiss(e); c.setShowDismissEventModal(true); } }]} />}
      </div>
    </li>
  );
}

function Albums({ c }: { c: Ctl }) {
  const w = useEventWords(), all = c.albums as Album[], shared = all.filter((a) => a.shared).length, list = c.filteredAlbums as Album[], [copied, setCopied] = useState<string | null>(null);
  useEffect(() => { if (!copied) return; const i = window.setTimeout(() => setCopied(null), 2400); return () => window.clearTimeout(i); }, [copied]);
  if (!all.length) return <Nothing title={w.albums0} line={w.albums0Line}>{c.canCreateEvents && <button type="button" className="ln-btn ln-btn-pink" onClick={() => c.handleOpenCreateAlbum()}>{w.newAlbum}</button>}</Nothing>;
  return (
    <>
      <div className="kt-tools"><Choice<'all' | 'shared' | 'unshared'> value={c.albumFilter} onChange={c.setAlbumFilter} label={w.sides.albums} options={[['all', w.all, all.length], ['shared', w.shared, shared], ['unshared', w.unshared, all.length - shared]]} /><Find value={c.albumSearch} onChange={c.setAlbumSearch} label={w.findAlbum} /></div>
      {!list.length ? <Nothing title={w.no} /> : <ul className="hm-piles ph-all">{list.map((a) => <li key={a.id}><AlbumPile c={c} a={a} copied={copied === a.id} onCopied={() => setCopied(a.id)} /></li>)}</ul>}
      <p className="ln-hear" role="status">{copied ? w.copied : ''}</p>
    </>
  );
}
function AlbumPile({ c, a, copied, onCopied }: { c: Ctl; a: Album; copied: boolean; onCopied: () => void }) {
  const w = useEventWords(), { t } = useLanguage(), link = c.buildAlbumLink(a), hidden = notVisibleBadge(a), name = named(a.title), faces = !(a.isStandalone && a.albumType === 'standalone' && !a.faceRecognitionEnabled && !a.inviteCode);
  const open = () => { c.setSelectedAlbum(a); c.setViewerAlbum(a); c.setCurrentImageIndex(0); c.setShowAlbumBrowseModal(true); }, send = () => { c.setSelectedAlbum(a); c.setShowSendModal(true); };
  const who = a.isStandalone ? named(a.location) || w.own : [named(a.eventTitle), a.clientName && w.for(named(a.clientName))].filter(Boolean).join(', ');
  const main: Deed | null = a.isLocked ? { word: w.restore, go: () => c.setRestoreAlbum(a) } : hidden ? { word: w.publish, go: () => c.handleOpenFaceAI(a) } : !a.isStandalone && !a.sharedWithClient ? { word: w.send, go: send } : link ? { word: copied ? w.copied : w.link, go: () => c.copyToClipboard(link, onCopied) } : null;
  const deeds: (Deed | false | null | undefined)[] = a.isLocked ? [] : [
    !!link && main?.word !== w.link && !copied && { word: w.link, go: () => c.copyToClipboard(link, onCopied) }, a.isFreeAlbum && a.isStandalone && { word: w.resend, go: send }, faces && (a.faceRecognitionEnabled || !a.isStandalone) && { word: a.faceRecognitionEnabled ? w.faces : w.facesOff, sign: 'people', go: () => c.handleOpenFaceAI(a) },
    c.canEditAlbum(a) && { word: a.sharedWithClient ? w.editDays(c.getEditDaysRemaining(a) ?? 0) : w.edit, sign: 'pen', go: () => c.handleOpenEdit(a) },
    !a.sharedWithClient ? { word: w.remove, sign: 'trash', bad: true, go: () => { c.setAlbumToDelete(a); c.setShowDeleteConfirm(true); } } : c.canDismissAlbum(a) && { word: w.dismiss, sign: 'cross', go: () => { c.setAlbumToDismiss(a); c.setShowDismissAlbumModal(true); } }];
  return <><Pile album={{ coverImage: a.coverImage, images: (a.images as string[] | undefined) ?? [] }} name={name} onPress={open} locked={a.isLocked} band={hidden ? w.unseen : undefined} line={a.isLocked ? w.archived : [`${a.photoCount} ${t('photos')}`, a.views > 0 && w.views(a.views), who].filter(Boolean).join(', ')}><Dots label={w.more(name)} deeds={deeds} /></Pile>{main && <button type="button" className="ln-btn ln-btn-2 ln-btn-line pile-do" onClick={main.go}>{main.word}</button>}</>;
}
