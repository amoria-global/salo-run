'use client';
/** The photographers somebody has booked, and everything done with one of them. Rules, sums and requests are those of useBookedPhotographers. */
import Link from 'next/link';
import { useId, useState } from 'react';
import { fmtDay } from '@/app/components/glass/format';
import type { BookedPhotographersController } from '@/app/components/photographers/useBookedPhotographers';
import PayNowModal, { type Payment } from '@/app/components/UnlockModal';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';
import { bookingDueUsd, bookingIsOwed } from '@/lib/bookingMoney';
import Dialog from '../Dialog';
import { Choice, Dots, Find, Nothing, Pick, Sure, Top, useKitWords } from '../kit';
import { Missing, Pen, Shape, Sign, named } from '../parts';
import { Face } from '../talk/Inbox';
import Tip from './Tip';
import { usePeopleWords } from './words';
import './people.css';

type C = BookedPhotographersController; type P = C['photographers'][number]; type B = P['bookings'][number];
const ORDERS = ['recent-desc', 'recent-asc', 'rating-desc', 'bookings-desc', 'spent-desc'] as const;
const nameOf = (p: P) => named(`${p.firstName} ${p.lastName}`), first = (p: P) => named(p.firstName) || nameOf(p);
const cover = (e: React.SyntheticEvent<HTMLImageElement>) => { const i = e.currentTarget; if (!i.src.endsWith('/coverr.jpg')) i.src = '/coverr.jpg'; };

export const Stars = ({ n }: { n: number }) => <span className="stars" aria-hidden="true">{[1, 2, 3, 4, 5].map((i) => <svg key={i} width="18" height="18" viewBox="0 0 24 24" data-on={i <= Math.round(n) || undefined}><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" /></svg>)}</span>;

const openRebook = (c: C, p: P) => { c.setSelectedPhotographer(null); c.setRebookPhotographer(p); c.setSelectedRebookEventId(''); c.setRebookEventType(''); c.setRebookDate(''); c.setRebookTime(''); c.setRebookLocation(''); c.setRebookNotes(''); c.setRebookPackageId(''); c.setRebookError(null); c.setShowRebookModal(true); };
const openReview = (c: C, p: P) => { c.setSelectedPhotographer(null); c.setReviewPhotographer(p); c.setReviewRating(p.myRating || 5); c.setReviewText(p.myReview || ''); c.setShowReviewModal(true); };

export default function Crew({ ctl: c }: { ctl: C }) {
  const w = usePeopleWords(), o = w.crew, { t, language } = useLanguage(), { formatPriceIso: money } = useCurrency(), all = c.photographers, liked = all.filter((p) => p.isFavorite).length, due = c.photographersWithPendingPayments.length, inbox = (p: P) => `/user/${c.userRole}/inbox?photographerId=${encodeURIComponent(p.id)}`;
  const invite = () => { c.setShowInviteModal(true); c.setInviteEmail(''); c.setInviteError(null); c.setInviteCopied(false); }, pay = (p: P, b: B) => { c.setPaymentBooking({ photographer: p, booking: b }); c.setShowPaymentModal(true); };
  const deeds = (p: P) => [{ word: o.profile, go: () => c.setSelectedPhotographer(p) }, { word: o.rebook, go: () => openRebook(c, p) }, c.hasCompletedEvent(p) && { word: p.myReview ? o.editReview : o.review, go: () => openReview(c, p) }, { word: p.isFavorite ? o.unkeep : o.keep, go: () => void c.toggleFavorite(p.id) }, { word: o.report, bad: true, go: () => { c.setReportPhotographer(p); c.setShowReportModal(true); } }];
  const b = c.paymentBooking, paid: Payment | null = b && { id: 1, declarationId: b.booking.declarationId || b.booking.id, eventId: undefined, date: b.booking.eventDate, eventName: named(b.booking.eventName), eventType: b.booking.eventType, photographerName: nameOf(b.photographer), photographerImage: b.photographer.profileImage, method: '-', amount: '', amountNum: bookingDueUsd(b.booking) ?? 0, paidAmount: 0, status: b.booking.paymentStatus, invoiceNumber: '' };
  return (
    <main className="ln kt" data-no-translate=""><div className="ln-in">
      {c.photographersLoaded && !all.length && !c.photographersError ? <Nothing title={o.none} line={o.noneLine}><button type="button" className="ln-btn ln-btn-pink" onClick={invite}>{o.invite}</button></Nothing> : (
        <><Top title={o.title} line={o.line}><button type="button" className="ln-btn ln-btn-line" onClick={invite}>{o.invite}</button></Top>
          {due > 0 && c.activeTab !== 'pending_payments' && <p className="kt-note" role="status">{o.owe(money(c.totalPendingAmount))} <button type="button" className="ln-text" onClick={() => c.setActiveTab('pending_payments')}>{o.show}</button></p>}
          {all.length > 3 && <div className="kt-tools">{(liked > 0 || due > 0) && <Choice value={c.activeTab} onChange={c.setActiveTab} label={o.which} options={([['all', o.all], ...(liked ? [['favorites', o.liked, liked]] : []), ...(due ? [['pending_payments', o.due, due]] : [])]) as [typeof c.activeTab, string, number?][]} />}
            <Pick value={`${c.sortBy}-${c.sortOrder}`} onChange={(v) => { const [s, d] = v.split('-'); c.setSortBy(s as typeof c.sortBy); c.setSortOrder(d as typeof c.sortOrder); }} label={o.order} options={ORDERS.map((k) => [k, o.orders[k]])} />
            {c.specializations.length > 1 && <Pick value={c.selectedSpecialization ?? ''} onChange={(v) => c.setSelectedSpecialization(v || null)} label={o.can} options={[['', o.all], ...c.specializations.map((s) => [s, t(s)] as [string, string])]} />}<Find value={c.searchQuery} onChange={c.setSearchQuery} label={o.find} /></div>}
          {!c.photographersLoaded ? <div role="status" className="crew">{[0, 1, 2].map((i) => <Shape key={i} h={330} />)}</div> : c.photographersError && !all.length ? <Missing say={o.missing} again={w.again} onAgain={c.retryPhotographers} />
            : !c.filteredPhotographers.length ? <p className="hm-quiet"><b>{o.no}.</b> {o.noLine}</p> : (
              <ul className="crew">{c.filteredPhotographers.map((p) => { const owed = p.bookings.find(bookingIsOwed), sum = owed ? bookingDueUsd(owed) ?? 0 : 0, place = [p.location.city, p.location.country].filter(Boolean).join(', '); return (
                <li key={p.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <button type="button" className="crew-pic" onClick={() => c.setSelectedPhotographer(p)} aria-label={`${o.profile}: ${nameOf(p)}`}><img src={p.coverImage || '/coverr.jpg'} alt="" loading="lazy" onError={cover} /></button>
                  <Face name={nameOf(p)} src={p.profileImage} size={74} /><Dots label={w.more(nameOf(p))} deeds={deeds(p)} />
                  <h2>{nameOf(p)}</h2><p>{place}</p><p className="crew-stars">{p.rating && p.reviewCount ? <><Stars n={p.rating} /><span className="ln-hear">{o.stars(p.rating.toFixed(1), p.reviewCount)}</span><span aria-hidden="true">{p.rating.toFixed(1)}</span></> : o.fresh}</p>
                  <p><b>{o.times(p.totalBookingsWithClient)}</b> {o.last(p.lastEventName && named(p.lastEventName), fmtDay(p.lastBookingDate, language))}</p>
                  <div className="ln-acts">{owed && sum > 0 ? <button type="button" className="ln-btn ln-btn-pink" onClick={() => pay(p, owed)}>{o.pay(money(sum))}</button> : <button type="button" className="ln-btn ln-btn-navy" onClick={() => openRebook(c, p)}>{o.rebook}</button>}<Link className="ln-btn ln-btn-line" href={inbox(p)}>{w.write}</Link></div>
                </li>); })}</ul>
            )}</>
      )}
      {c.selectedPhotographer && <Who c={c} p={c.selectedPhotographer} pay={pay} inbox={inbox(c.selectedPhotographer)} />}
      {c.showRebookModal && c.rebookPhotographer && <Again c={c} p={c.rebookPhotographer} inbox={inbox(c.rebookPhotographer)} />}
      {c.showReviewModal && c.reviewPhotographer && <Review c={c} p={c.reviewPhotographer} />}
      {c.tipEventId && c.pendingReviewPhotographer && <Tip eventId={c.tipEventId} name={first(c.pendingReviewPhotographer)} onDone={(paid) => { c.setSuccessMessage(paid ? w.tip.thanks(first(c.pendingReviewPhotographer!)) : w.tip.out); c.setTipEventId(null); c.setPendingReviewPhotographer(null); c.setShowSuccessModal(true); }} />}
      {c.showReportModal && c.reportPhotographer && <Report c={c} p={c.reportPhotographer} />}
      {c.showInviteModal && <Invite c={c} />}
      {c.showPaymentModal && paid && <PayNowModal isOpen onClose={() => { c.setShowPaymentModal(false); c.setPaymentBooking(null); }} payment={paid} onPaymentSuccess={() => { c.setShowPaymentModal(false); c.setPaymentBooking(null); c.retryPhotographers(); }} />}
      {c.showSuccessModal && <Dialog labelledBy="cr-ok" onClose={c.handleSuccessClose} closeLabel={w.close}><h2 id="cr-ok">{t(c.successMessage)}</h2><div className="dg-acts"><button type="button" className="ln-btn ln-btn-pink" onClick={c.handleSuccessClose}>{w.done}</button></div></Dialog>}
    </div></main>
  );
}

function Who({ c, p, pay, inbox }: { c: C; p: P; pay: (p: P, b: B) => void; inbox: string }) {
  const w = usePeopleWords(), o = w.crew, k = useKitWords(), { t, language } = useLanguage(), { formatPriceIso: money } = useCurrency(), place = [p.location.city, p.location.country].filter(Boolean).join(', ');
  return (
    <Dialog labelledBy="cr-who" wide onClose={() => c.setSelectedPhotographer(null)} closeLabel={k.close}>
      <div className="who-head"><Face name={nameOf(p)} src={p.profileImage} size={84} /><div><h2 id="cr-who">{nameOf(p)}</h2><p>{[place, p.verified && o.checked, p.experience > 0 && o.years(p.experience)].filter(Boolean).join(', ')}</p>{!!p.rating && !!p.reviewCount && <p className="crew-stars"><Stars n={p.rating} /> {o.stars(p.rating.toFixed(1), p.reviewCount)}</p>}</div></div>
      <div className="ln-acts who-acts"><button type="button" className="ln-btn ln-btn-pink" onClick={() => openRebook(c, p)}>{o.rebook}{p.startingPrice > 0 && `. ${o.from(money(p.startingPrice, p.startingCurrency || undefined))}`}</button><Link className="ln-btn ln-btn-line" href={inbox}>{w.write}</Link>{c.hasCompletedEvent(p) && <button type="button" className="ln-btn ln-btn-line" onClick={() => openReview(c, p)}>{p.myReview ? o.editReview : o.review}</button>}</div>
      {p.portfolioImages.length > 0 && <><h3><Pen text={o.work} brand={false} /></h3><ul className="who-work">{p.portfolioImages.slice(0, 9).map((s, i) => <li key={i}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={s} alt="" loading="lazy" onError={(e) => { e.currentTarget.parentElement!.hidden = true; }} /></li>)}</ul></>}
      {p.bio && <><h3>{o.about}</h3><p className="who-bio">{p.bio}</p></>}
      {p.specializations.length > 0 && <><h3>{o.can}</h3><p>{p.specializations.map((s) => t(s)).join(', ')}</p></>}
      {p.bookings.length > 0 && <><h3><Pen text={o.yours} brand={false} /></h3><p>{o.spent}: <b>{money(p.totalSpent)}</b></p>
        <ul className="few who-list">{p.bookings.map((b) => { const owed = bookingIsOwed(b), sum = bookingDueUsd(b) ?? 0; return <li key={b.id}><p><b>{named(b.eventName)}</b><small>{[fmtDay(b.eventDate, language), b.eventType && t(b.eventType), o.state[b.status]].filter(Boolean).join(', ')}</small></p>{owed && sum > 0 ? <button type="button" className="ln-btn ln-btn-2 ln-btn-pink" onClick={() => pay(p, b)}>{o.pay(money(sum))}</button> : b.declarationId ? <Link className="ln-text" href={`/user/${c.userRole}/payments/${b.declarationId}`}>{o.receipt}</Link> : <span />}</li>; })}</ul></>}
      {p.myReview && <><h3>{o.said}</h3><Stars n={p.myRating || 0} /><p className="who-bio">{p.myReview}</p></>}
    </Dialog>
  );
}

function Again({ c, p, inbox }: { c: C; p: P; inbox: string }) {
  const w = usePeopleWords(), a = w.again2, k = useKitWords(), { t, language } = useLanguage(), { formatPriceIso: money } = useCurrency(), id = useId(), ready = !!(c.rebookPackageId && c.rebookEventType && c.rebookDate && c.rebookTime && c.rebookLocation), fixed = !!c.selectedRebookEventId, today = new Date().toLocaleDateString('en-CA');
  return (
    <Dialog labelledBy={id} wide busy={c.isSubmittingRebook} onClose={() => c.setShowRebookModal(false)} closeLabel={k.close}><h2 id={id}><Pen text={a.title(first(p))} brand={false} /></h2><p>{a.line}</p>
      <form className="kt-form" onSubmit={(e) => { e.preventDefault(); if (ready && !c.isSubmittingRebook) void c.handleSendBookingRequest(); }}>
        <fieldset className="wd-pick"><legend>{a.pack}</legend>{c.rebookPackagesLoading ? <Shape h={62} /> : c.rebookPackagesError ? <p className="wrong" role="alert">{a.packLost}</p> : !c.rebookPackages.length ? <p>{a.noPack} <Link className="ln-text" href={inbox}>{w.write}</Link></p>
          : c.rebookPackages.map((x) => { const name = named(x.name || x.packageName || x.title), sum = Number(x.price ?? x.amount) || 0, cur = x.currencyAbbreviation || x.currency?.abbreviation || (typeof x.currency === 'string' ? x.currency : undefined); return <label key={x.id}><input type="radio" name={`${id}p`} checked={c.rebookPackageId === x.id} onChange={() => c.setRebookPackageId(x.id)} /><span><b>{name}</b>{sum > 0 && <small>{money(sum, cur)}</small>}</span></label>; })}</fieldset>
        {c.rebookEvents.length > 0 && <label className="fld">{a.event}<select value={c.selectedRebookEventId} disabled={c.rebookEventsLoading} onChange={(e) => c.handleRebookEventSelect(e.target.value)}><option value="">{a.fresh}</option>{c.rebookEvents.map((x) => <option key={x.id} value={x.id}>{[named(x.title), fmtDay(x.eventDate, language)].filter(Boolean).join(', ')}</option>)}</select></label>}
        <label className="fld">{a.what}<input list={`${id}k`} value={c.rebookEventType} readOnly={fixed && !!c.rebookEventType} onChange={(e) => c.setRebookEventType(e.target.value)} /></label><datalist id={`${id}k`}>{p.specializations.map((s) => <option key={s} value={t(s)} />)}</datalist>
        <div className="kt-two"><label className="fld">{a.day}<input type="date" min={today} value={c.rebookDate} onChange={(e) => c.setRebookDate(e.target.value)} /></label><label className="fld">{a.time}<input type="time" value={c.rebookTime} onChange={(e) => c.setRebookTime(e.target.value)} /></label></div>
        <label className="fld">{a.where}<input value={c.rebookLocation} onChange={(e) => c.setRebookLocation(e.target.value)} /></label><label className="fld">{a.notes} <small>{w.optional}</small><textarea rows={3} value={c.rebookNotes} onChange={(e) => c.setRebookNotes(e.target.value)} /></label>
        {c.rebookError && <p className="wrong" role="alert">{t(c.rebookError)}</p>}
        <div className="dg-acts"><button type="submit" className="ln-btn ln-btn-pink" disabled={!ready || c.isSubmittingRebook}>{c.isSubmittingRebook ? w.sending : a.send}</button></div>
      </form></Dialog>
  );
}

function Review({ c, p }: { c: C; p: P }) {
  const w = usePeopleWords(), r = w.review, k = useKitWords(), { t, language } = useLanguage(), id = useId(), close = () => { c.setShowReviewModal(false); c.setSelectedReviewEventId(''); c.setReviewEvents([]); c.setReviewError(null); };
  return (
    <Dialog labelledBy={id} busy={c.isSubmittingReview} onClose={close} closeLabel={k.close}><h2 id={id}><Pen text={r.title(first(p))} brand={false} /></h2><p>{r.line}</p>
      {c.reviewEventsLoading ? <div role="status" className="wd-wait"><Shape h={48} /><Shape h={90} /></div> : !c.reviewEvents.length ? <p className="kt-note">{r.none}</p> : (
        <form className="kt-form" onSubmit={(e) => { e.preventDefault(); if (!c.isSubmittingReview) void c.submitReview(); }}>
          <label className="fld">{r.event}<select value={c.selectedReviewEventId} onChange={(e) => c.setSelectedReviewEventId(e.target.value)}><option value="" />{c.reviewEvents.map((e) => <option key={e.id} value={e.id}>{[named(e.title), fmtDay(e.eventDate, language)].filter(Boolean).join(', ')}</option>)}</select></label>
          <fieldset className="rate"><legend>{r.stars}</legend>{[1, 2, 3, 4, 5].map((n) => <label key={n} data-on={n <= c.reviewRating || undefined}><input type="radio" name={`${id}s`} checked={c.reviewRating === n} onChange={() => c.setReviewRating(n)} aria-label={`${r.star(n)}, ${r.names[n]}`} /><svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" /></svg></label>)}<span aria-hidden="true">{r.names[c.reviewRating]}</span></fieldset>
          <label className="fld">{r.words}<textarea rows={4} value={c.reviewText} onChange={(e) => c.setReviewText(e.target.value)} /></label>{c.reviewError && <p className="wrong" role="alert">{t(c.reviewError)}</p>}
          <div className="dg-acts"><button type="submit" className="ln-btn ln-btn-pink" disabled={c.isSubmittingReview || !c.selectedReviewEventId || !c.reviewText.trim()}>{c.isSubmittingReview ? w.sending : r.send}</button></div></form>
      )}</Dialog>
  );
}

const REASONS = ['Inappropriate content', 'Fake profile', 'Spam or scam', 'Unprofessional behavior', 'Other'];
function Report({ c, p }: { c: C; p: P }) {
  const w = usePeopleWords(), r = w.report, k = useKitWords(), id = useId(), [state, setState] = useState<'' | 'failed' | 'sent'>(''), close = () => { c.setShowReportModal(false); c.setReportReason(''); c.setReportDescription(''); };
  const send = async () => {
    c.setIsSubmittingReport(true); setState('');
    try {
      const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/${c.userRole === 'event-coordinator' ? 'coordinator' : 'customer'}/photographers/${p.id}/report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: c.reportReason, description: c.reportDescription }) });
      setState(res.ok && (await res.json().catch(() => null))?.action !== 0 ? 'sent' : 'failed');
    } catch { setState('failed'); } finally { c.setIsSubmittingReport(false); }
  };
  if (state === 'sent') return <Dialog labelledBy={id} onClose={close} closeLabel={k.close}><h2 id={id}>{r.thanks}</h2><div className="dg-acts"><button type="button" className="ln-btn ln-btn-pink" onClick={close}>{w.done}</button></div></Dialog>;
  return (
    <Sure bad title={r.title(nameOf(p))} line={r.line} yes={c.isSubmittingReport ? w.sending : w.send} busy={c.isSubmittingReport} error={state === 'failed' ? r.failed : null} onNo={close} onYes={() => { if (c.reportReason) void send(); }}>
      <fieldset className="wd-pick"><legend className="ln-hear">{r.title(nameOf(p))}</legend>{REASONS.map((x, i) => <label key={x}><input type="radio" name={id} checked={c.reportReason === x} onChange={() => c.setReportReason(x)} /><span><b>{r.why[i]}</b></span></label>)}</fieldset>
      <label className="fld">{r.tell} <small>{w.optional}</small><textarea rows={3} value={c.reportDescription} onChange={(e) => c.setReportDescription(e.target.value)} /></label></Sure>
  );
}

function Invite({ c }: { c: C }) {
  const w = usePeopleWords(), i = w.invite, k = useKitWords(), { t } = useLanguage();
  return (
    <Dialog labelledBy="cr-inv" busy={c.isSendingInvite} onClose={() => c.setShowInviteModal(false)} closeLabel={k.close}><h2 id="cr-inv"><Pen text={i.title} brand={false} /></h2><p>{i.line}</p>
      <form onSubmit={(e) => { e.preventDefault(); if (!c.isSendingInvite) void c.handleInvitePhotographer(); }}><label className="fld">{i.email}<input type="email" required autoComplete="off" value={c.inviteEmail} aria-invalid={!!c.inviteError} onChange={(e) => { c.setInviteEmail(e.target.value); c.setInviteError(null); }} /></label>{c.inviteError && <p className="wrong" role="alert">{t(c.inviteError)}</p>}
        <div className="dg-acts"><button type="submit" className="ln-btn ln-btn-pink" disabled={c.isSendingInvite || !c.inviteEmail.trim()}>{c.isSendingInvite ? w.sending : w.send}</button></div></form>
      <p style={{ margin: '18px 0 8px' }}>{i.or}</p><div className="kt-link"><input readOnly value={c.inviteLink} aria-label={i.or} onFocus={(e) => e.target.select()} /><button type="button" className="ln-btn ln-btn-line" onClick={c.handleCopyInviteLink}>{c.inviteCopied ? <><Sign name="check" size={17} /> {i.copied}</> : i.copy}</button></div></Dialog>
  );
}
