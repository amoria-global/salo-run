'use client';
/**
 * One event, for all three roles: the room it will fill, the way there in stamps, who stands behind the camera, what is booked, and the
 * money. Rules, calls and windows are those of useEventDetail; nothing about payments is worked out here that was not before.
 */
import Link from 'next/link';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { formatTime, getPaymentStatusLabel, getStatusLabel, type EventDetailController } from '@/app/components/events/detail/useEventDetail';
import { ListingNote } from '@/app/components/glass/ListingNotice';
import { openHostWishes } from '@/app/components/live/hostWishesStore';
import { platformAlert } from '@/app/components/PlatformAlert';
import { useLanguage } from '@/app/context/LanguageContext';
import { convertToHybrid } from '@/app/lib/hybridBooking';
import { isOpenHybrid } from '@/app/lib/hybridStatus';
import { isShut, useDealOf } from '../deal/deal';
import DealNote from '../deal/DealNote';
import Cases, { useCases } from '../deal/Cases';
import { useCaseWords } from '../deal/caseWords';
import { Dots, Wide, type Deed } from '../kit';
import { Missing, Pen, Shape, Sign, Sum, named } from '../parts';
import { useEventWords } from './words';
import '../books/book.css';
import './events.css';

type Ctl = EventDetailController;
const up = (s?: string | null) => (s ?? '').toUpperCase();
const toneOf = (s?: string | null) => { const v = up(s); return ['COMPLETED', 'ACCEPTED', 'PAID', 'PUBLISHED', 'CONFIRMED', 'RELEASED'].includes(v) ? 'good' : ['PENDING', 'PARTIAL', 'PAUSED', 'PENDING_CUSTOMER_CONFIRMATION', 'HELD'].includes(v) ? 'wait' : ['REJECTED', 'CANCELLED', 'FAILED', 'DECLINED', 'HYBRID_TIMEOUT', 'MATCHING_FAILED', 'ONGOING', 'LIVE'].includes(v) ? 'bad' : 'blue'; };

export default function EventPage({ ctl: c, modals }: { ctl: Ctl; modals: ReactNode }) {
  const w = useEventWords(), { t, language } = useLanguage(), e = c.event, studio = c.userRole === 'photographer', list = `/user/${c.userRole}/events`;
  const deal = useDealOf(e && ['PENDING', 'ACCEPTED'].includes(up(e.bookingStatus)) ? e.id : null), shut = isShut(deal);
  const [asked, askAgain] = useCases(e?.photographerName || e?.bookingStatus ? e?.id ?? null : null), look = asked.state === 'here' ? asked.data : null, cw = useCaseWords(), [open, setOpen] = useState<'cancel' | 'complain' | null>(null);
  if (!e) return <main className="ln kt" data-no-translate=""><div className="ln-in"><Link href={list} className="ln-text"><Sign name="left" size={18} />{studio ? w.backStudio : w.back}</Link>{c.loading ? <div role="status"><Shape h={380} r={14} /><br /><Shape h={160} r={14} /></div> : <Missing say={<>{w.gone} {c.error && t(c.error)}</>} again={w.again} onAgain={() => void c.fetchEvent()} />}</div></main>;

  const status = up(e.status), booking = up(e.bookingStatus), done = up(e.completionStatus), busy = (k: string) => c.actionLoading === k, place = named([e.venueName, e.address, e.city, e.country].filter((x, i, all) => x && all.indexOf(x) === i).join(', '));
  const qr = () => { c.setQrJustPublished(false); c.setQrOpen(true); }, d = e.date ? new Date(`${String(e.date).slice(0, 10)}T12:00`) : null, day = d && !Number.isNaN(+d) ? d.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const due = c.payments.find((x) => x.status === 'PENDING' || x.status === 'PARTIAL');
  const can: Deed[] = !studio ? [
    ...(done === 'PENDING_CUSTOMER_CONFIRMATION' ? [{ word: t('Confirm completion'), go: () => c.setShowCompletionModal(true) }] : []),
    ...(c.hasPendingPayments && due && !shut ? [{ word: w.payNow, go: () => c.handlePayNowClick(due) }] : []),
    ...(status !== 'PUBLISHED' && status !== 'COMPLETED' ? [{ word: busy('publish') ? t('Publishing…') : t('Publish'), off: busy('publish'), go: c.handlePublish }] : []),
    ...(status === 'PUBLISHED' ? [{ word: t('QR code'), go: qr }] : []),
    { word: w.wishes, go: () => openHostWishes({ eventId: e.id, title: e.title }) },
  ] : booking === 'PENDING' ? [{ word: busy('accept') ? t('Accepting…') : w.accept, off: busy('accept'), go: () => c.setShowAcceptModal(true) }, { word: w.decline, go: () => c.setShowDeclineModal(true) }]
    : booking === 'ACCEPTED' ? [
      { word: w.deliver, go: () => c.goToEventAction('createAlbum') }, ...(e.hasLiveStream ? [{ word: w.stream, go: () => c.goToEventAction('stream') }] : []), ...(done !== 'COMPLETED' ? [{ word: busy('markComplete') ? t('Marking…') : w.finish, off: busy('markComplete'), go: c.handleMarkComplete }] : []),
    ] : [];
  const deeds: (Deed | false)[] = studio ? [{ word: w.wishes, go: () => openHostWishes({ eventId: e.id, title: e.title }) }, booking === 'ACCEPTED' && e.isPublished && { word: t('Share'), go: c.handleShareEvent }, booking === 'ACCEPTED' && status === 'PUBLISHED' && { word: t('QR code'), go: qr }]
    : [{ word: t('Edit'), sign: 'pen', href: `${list}?edit=${encodeURIComponent(e.id)}` }, status === 'PUBLISHED' && { word: busy('unpublish') ? t('Unpublishing…') : t('Unpublish'), off: busy('unpublish'), go: c.handleUnpublish }, c.isEventPausable() && { word: t('Pause'), off: busy('pause'), go: () => c.setShowPauseConfirm(true) }, c.isEventResumable() && { word: t('Resume'), off: busy('resume'), go: c.handleResume }, c.isEventDeletable() && { word: t('Delete'), sign: 'trash', bad: true, go: () => c.setShowDeleteConfirm(true) }];
  if (look?.on && look.cancel.possible) deeds.push({ word: cw.cancel, sign: 'cross', bad: true, go: () => setOpen('cancel') });
  if (look?.on && look.canComplain) deeds.push({ word: cw.complain, sign: 'bell', go: () => setOpen('complain') });
  const facts: [string, ReactNode][] = [[w.when, <>{day}<small>{e.time ? formatTime(e.time) : ''}{e.endTime ? ` ${t('to')} ${formatTime(e.endTime)}` : ''}</small></>], [w.place, <>{place || w.noPlace}{e.latitude && e.longitude ? <small><a href={`https://www.google.com/maps/search/?api=1&query=${e.latitude},${e.longitude}`} target="_blank" rel="noopener noreferrer">{w.map}</a></small> : null}</>]];
  if (e.maxGuests > 0) facts.push([w.room, w.guests(e.maxGuests)]); if (e.organizer) facts.push([t('Organizer'), named(e.organizer)]); if (e.duration) facts.push([t('Duration'), e.duration]); if (e.eventType) facts.push([t('Event type'), t(e.eventType)]); if (e.category && e.category !== e.eventType) facts.push([t('Category'), t(e.category)]); if (e.eventVisibility) facts.push([t('Visibility'), t(e.eventVisibility.charAt(0) + e.eventVisibility.slice(1).toLowerCase())]);

  return (
    <>
      <main className="ln ep" data-no-translate="">
        <header className="ep-hero" data-live={status === 'ONGOING' || undefined}>
          {e.bannerImage && <Wide src={e.bannerImage} />}
          <div className="ln-in"><Link href={list} className="ln-text"><Sign name="left" size={18} />{studio ? w.backStudio : w.back}</Link><p className="kt-state" data-tone={toneOf(e.status)}>{t(getStatusLabel(e.status))}</p><h1>{named(e.title)}</h1><p>{[day, e.time && formatTime(e.time), named(e.city || e.address)].filter(Boolean).join(', ')}</p>
            <div className="ln-acts">{can.slice(0, 3).map((x, i) => <button key={x.word} type="button" className={`ln-btn ${i ? 'hm-glass' : 'ln-btn-pink'}`} disabled={x.off} onClick={x.go}>{x.word}</button>)}<Dots label={w.more(named(e.title))} deeds={[...can.slice(3), ...deeds]} /></div></div>
        </header>
        <div className="ln-in">
          <ListingNote e={e} />
          {e.description && <p className="ep-about">{e.description}</p>}{e.tags?.length > 0 && <p className="ln-fine">{e.tags.map((x) => named(x)).join(', ')}</p>}
          {e.bookingProgress?.length > 0 && <section aria-labelledby="ep-way"><h2 id="ep-way" className="kt-h">{w.way}</h2><ol className="stamps">{e.bookingProgress.map((s, i) => <li key={s.key} data-state={s.done ? 'done' : i === e.bookingProgress.findIndex((x) => !x.done) ? 'current' : 'todo'} style={{ '--i': i } as CSSProperties}><span><b>{t(s.label)}</b>{s.done && <small className="ln-hear">{t('done')}</small>}</span></li>)}</ol></section>}
          <Cases look={look} eventId={e.id} open={open} onOpen={setOpen} done={() => { askAgain(); void c.fetchEvent(); }} />
          <DealNote deal={deal} role={c.userRole} eventId={e.id} />
          <div className="ep-two">
            {!studio && <section aria-labelledby="ep-who"><h2 id="ep-who" className="kt-h"><Pen text={w.who} brand={false} /></h2><Who c={c} /></section>}
            <section aria-labelledby="ep-pack"><h2 id="ep-pack" className="kt-h">{w.booked}</h2>
              {!e.packageName ? <p className="ln-fine">{w.noPack}</p> : (
                <article className="pack" data-metal={(e.packagePrice ?? 0) > 0 ? 'gold' : 'silver'}><h3>{named(e.packageName)}</h3>{e.packagePrice != null && <strong><Sum amount={e.packagePrice} from={e.packageCurrencyAbbreviation || undefined} /></strong>}
                  <ul>{!!e.packageDurationHours && <li>{e.packageDurationHours} {t(e.packageDurationHours === 1 ? 'hour' : 'hours')}</li>}{!!e.packageIncludedPhotos && <li>{e.packageIncludedPhotos} {t('photos')}</li>}{!!e.packageIncludedVideos && <li>{e.packageIncludedVideos} {t('videos')}</li>}</ul>{e.packageDescription && <p>{e.packageDescription}</p>}</article>
              )}
              {e.completionStatus && <p className="kt-state" data-tone={toneOf(e.completionStatus)} style={{ marginTop: 14 }}>{t(getStatusLabel(e.completionStatus))}</p>}
            </section>
          </div>
          <Money c={c} shut={shut} />
          <section aria-labelledby="ep-facts"><h2 id="ep-facts" className="kt-h">{w.facts}</h2><dl className="kt-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
        </div>
      </main>
      {modals}
    </>
  );
}

/** Who photographs. The five situations, their notices and what can be done in each are taken over from the older card. */
function Who({ c }: { c: Ctl }) {
  const w = useEventWords(), { t } = useLanguage(), e = c.event!, state = String(e.eventStatus || e.status), find = `/user/${c.userRole === 'event-coordinator' ? 'event-coordinator' : 'client'}/photographers?lat=${e.latitude ?? -1.9536}&lng=${e.longitude ?? 30.0606}&eventDate=${encodeURIComponent(e.eventDate || e.date || '')}`;
  const again = async () => {
    c.setActionLoading('retry-hybrid');
    try { const n = (await convertToHybrid(c.eventId)).invitedCount; platformAlert(n ? `Posted again. ${n} photographer${n === 1 ? ' was' : 's were'} alerted.` : 'Posted again, but nobody fits right now. Find a Photographer to book one yourself.', { tone: n ? 'success' : 'warning' }); void c.fetchEvent(); } catch (x) { platformAlert((x as Error)?.message || 'Could not retry matching', { tone: 'danger' }); } finally { c.setActionLoading(null); }
  };
  if (e.photographerName) return (
    <article className="who">{/* eslint-disable-next-line @next/next/no-img-element */}
      <span>{e.photographerImage ? <img src={e.photographerImage} alt="" /> : named(e.photographerName).slice(0, 1)}</span><div><h3>{named(e.photographerName)}</h3>{e.bookingStatus && <p className="kt-state" data-tone={toneOf(e.bookingStatus)}>{t(getStatusLabel(e.bookingStatus))}</p>}<Link href={`/user/${c.userRole}/inbox`} className="ln-text">{t('Message')}</Link></div></article>
  );
  if (['HYBRID_TIMEOUT', 'MATCHING_FAILED'].includes(state)) return <><p>{t('Post My Event did not find a photographer this time. Post it again with the same requirements, or use Find a Photographer and choose one yourself.')}</p><div className="ln-acts" style={{ marginTop: 12 }}><Link href={find} className="ln-btn ln-btn-navy">{t('Find a photographer')}</Link><button type="button" className="ln-btn ln-btn-line" disabled={c.actionLoading === 'retry-hybrid'} onClick={() => void again()}>{c.actionLoading === 'retry-hybrid' ? t('Reactivating…') : t('Post again')}</button></div></>;
  if (state === 'MATCHES_AWAITING_SELECTION') return <><p><b>{t('Matching complete. Choose your photographer')}</b></p><p>{t('Verified local creators accepted your event brief. Compare their match tiers, reviews, ratings and proposed rates, then confirm your photographer to lock your date.')}</p><button type="button" className="ln-btn ln-btn-pink" style={{ marginTop: 12 }} onClick={() => c.setShowCandidatesModal(true)}>{w.choose}</button></>;
  if (isOpenHybrid(e.bookingMode, e.eventStatus || e.status, e.photographerId)) return <><p>{t('Local photographers are reviewing your brief.')}</p><button type="button" className="ln-btn ln-btn-navy" style={{ marginTop: 12 }} onClick={() => c.setShowCandidatesModal(true)}>{w.answers}</button></>;
  return <><p>{w.nobody}.</p><Link href={find} className="ln-btn ln-btn-navy" style={{ marginTop: 12 }}>{t('Find a photographer')}</Link></>;
}

/** Each payment is a ticket with a ring that closes as it is paid. What is held and what is free is said in words. */
function Money({ c, shut }: { c: Ctl; shut: boolean }) {
  const w = useEventWords(), { t } = useLanguage();
  if (!c.payments.length) return c.event!.packageName ? <section aria-labelledby="ep-money"><h2 id="ep-money" className="kt-h"><Pen text={w.money} brand={false} /></h2><p className="ln-fine">{w.noPay}</p></section> : null;
  return (
    <section aria-labelledby="ep-money"><h2 id="ep-money" className="kt-h"><Pen text={w.money} brand={false} /></h2>
      <dl className="kt-facts ep-sums"><div><dt>{w.total}</dt><dd><Sum amount={c.totalAmount} /></dd></div><div><dt>{w.paid}</dt><dd><Sum amount={c.totalPaid} /></dd></div><div><dt>{w.left}</dt><dd><Sum amount={Math.max(0, c.totalRemaining)} /></dd></div></dl>
      <ul className="stubs">{c.payments.map((p, i) => {
        const open = p.status === 'PENDING' || p.status === 'PARTIAL', held = p.escrowStatus === 'HELD', freed = p.escrowStatus === 'RELEASED', left = p.amountInUsd - p.paidAmountInUsd, kept = p.heldAmountInUsd, part = p.amountInUsd > 0 ? Math.min(1, p.paidAmountInUsd / p.amountInUsd) : 0;
        return (
          <li key={p.id || i} className="stub"><span className="stub-ring" style={{ '--p': part } as CSSProperties} role="img" aria-label={w.share(Math.round(part * 100))}>{part >= 1 ? <Sign name="check" size={26} /> : <b>{Math.round(part * 100)}</b>}</span>
            <div><h3>{t(p.paymentType || 'Booking payment')}</h3><strong><Sum amount={p.amountInUsd} /></strong><p className="kt-state" data-tone={toneOf(p.status)}>{t(getPaymentStatusLabel(p.status))}</p>
              <p>{left > 0 ? <>{w.left}: <Sum amount={left} /></> : w.full}</p>
              {!!p.escrowPercentage && <p className="ln-fine">{freed ? w.freed : w.held(p.escrowPercentage)}.</p>}{kept > 0 && <p className="ln-fine">{w.free}: <Sum amount={p.amountInUsd - kept} />. {w.kept}: <Sum amount={kept} />.</p>}{held && <p className="ln-fine">{p.eventCompletionStatus === 'COMPLETED' ? w.canFree : w.whenDone}</p>}</div>
            {open && !held && !shut && <button type="button" className="ln-btn ln-btn-pink" onClick={() => c.handlePayNowClick(p)}>{w.payNow}</button>}</li>
        );
      })}</ul>
    </section>
  );
}
