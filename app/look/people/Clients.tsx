'use client';
/** A photographer's clients and the requests they send. What belongs to whom, the sums and the answers are those of usePhotographerClients. */
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { fmtDay } from '@/app/components/glass/format';
import type { APIBooking, Client, ClientsController } from '@/app/components/clients/usePhotographerClients';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { fetchPublicProfileUrl } from '@/app/lib/publicProfileLink';
import { useDashboardAuth } from '@/app/providers/AuthProvider';
import Dialog from '../Dialog';
import { Choice, Dots, Find, Nothing, Pick, Share, Sure, Top, useKitWords } from '../kit';
import { Sums } from '../money/parts';
import { Missing, Pen, Shape, named } from '../parts';
import { Face } from '../talk/Inbox';
import { Stars } from './Crew';
import { usePeopleWords } from './words';
import './people.css';

const nameOf = (c: Client) => named(`${c.firstName} ${c.lastName}`) || 'Client', inbox = (c: Client) => `/user/photographer/inbox?client=${encodeURIComponent(`${c.firstName} ${c.lastName}`)}`, open = (s: string) => s === 'pending' || s === 'partially_paid' || s === 'failed';
const ORDERS = ['recent-desc', 'recent-asc', 'bookings-desc', 'spent-desc'] as const;

export default function Clients({ ctl: c }: { ctl: ClientsController & { bookingError?: string | null } }) {
  const w = usePeopleWords(), o = w.clients, { t, language } = useLanguage(), { user } = useDashboardAuth(), { formatPriceIso: money } = useCurrency(), [give, setGive] = useState(false), [link, setLink] = useState<string | null>(null), all = c.clients;
  useEffect(() => { if (!give || link !== null) return; let on = true; fetchPublicProfileUrl(user).then((u) => on && setLink(u || ''), () => on && setLink('')); return () => { on = false; }; }, [give, link, user]);
  const back = useMemo(() => all.filter((x) => x.totalBookings >= 2).length, [all]), earned = useMemo(() => all.reduce((n, x) => n + (x.totalSpent || 0), 0), [all]), liked = all.filter((x) => x.isFavorite).length, due = c.clientsWithPendingPayments.length;
  const share = <button type="button" className="ln-btn ln-btn-pink" onClick={() => setGive(true)}>{o.share}</button>, asking = c.pendingCount > 0 || c.bookings.length > 0;
  return (
    <main className="ln kt" data-no-translate=""><div className="ln-in">
      {!c.clientsLoading && !all.length && !c.clientsError && !asking ? <Nothing title={o.none} line={o.noneLine}>{share}</Nothing> : (
        <><Top title={o.title} line={o.line}>{share}</Top>
          {asking && <div className="kt-tools"><Choice value={c.pageTab} onChange={c.setPageTab} label={o.which} options={[['clients', o.tabs.clients], ['bookings', o.tabs.bookings, c.pendingCount || undefined]]} /></div>}
          {c.pageTab === 'bookings' ? <Asks c={c} /> : c.clientsLoading ? <div role="status" className="ib-wait"><Shape h={74} /><Shape h={74} /><Shape h={74} /></div> : c.clientsError && !all.length ? <Missing say={o.missing} again={w.again} onAgain={c.retryClients} /> : (
            <><Sums list={[[o.sums.earned, money(earned)], ...((c.totalPendingAmount > 0 ? [[o.sums.wait, money(c.totalPendingAmount)]] : []) as [string, string][]), ...((c.totalTips > 0 ? [[o.sums.tips, money(c.totalTips)]] : []) as [string, string][]), [o.sums.people, all.length], [o.sums.back, back]]} />
              {all.length > 4 && <div className="kt-tools" style={{ marginTop: 30 }}>{(liked > 0 || due > 0) && <Choice value={c.activeFilter} onChange={c.setActiveFilter} label={o.filter} options={([['all', o.all], ...(liked ? [['favorites', o.liked, liked]] : []), ...(due ? [['pending_payments', o.due, due]] : [])]) as [typeof c.activeFilter, string, number?][]} />}<Pick value={`${c.sortBy}-${c.sortOrder}`} onChange={(v) => { const [s, d] = v.split('-'); c.setSortBy(s as typeof c.sortBy); c.setSortOrder(d as typeof c.sortOrder); }} label={o.order} options={ORDERS.map((k) => [k, o.orders[k]])} /><Find value={c.searchQuery} onChange={c.setSearchQuery} label={o.find} /></div>}
              {!c.filteredClients.length ? <p className="hm-quiet">{o.no}.</p> : <ul className="folk">{c.filteredClients.map((x) => { const last = [x.lastEventName ? named(x.lastEventName) : x.lastEventType && t(x.lastEventType), fmtDay(x.lastBookingDate, language)].filter(Boolean).join(', '); return (
                <li key={x.id}><button type="button" onClick={() => c.setSelectedClient(x)}><Face name={nameOf(x)} src={x.profileImage} size={56} /><b>{nameOf(x)}</b><span>{[x.location.city, last || o.times(0)].filter(Boolean).join('. ')}</span></button><p><strong>{money(x.totalSpent)}</strong><span>{o.times(x.totalBookings)}</span></p>
                  <div><Link className="ln-btn ln-btn-2 ln-btn-line" href={inbox(x)}>{w.write}</Link><Dots label={w.more(nameOf(x))} deeds={[{ word: o.look, go: () => c.setSelectedClient(x) }, { word: x.isFavorite ? o.unkeep : o.keep, go: () => void c.toggleFavorite(x.id) }, { word: o.remove, bad: true, go: () => c.setDeleteConfirmClient(x) }]} /></div></li>); })}</ul>}</>
          )}</>
      )}
      {c.selectedClient && <Who c={c} x={c.selectedClient} />}
      {give && link && <Share title={o.add} line={o.shareLine} link={link} text={nameOf({ firstName: user?.firstName, lastName: user?.lastName } as Client)} file="connekyt.png" onClose={() => setGive(false)} />}
      {give && !link && <Dialog labelledBy="cl-no" onClose={() => setGive(false)} closeLabel={w.close}><h2 id="cl-no">{o.add}</h2>{link === null ? <Shape h={90} /> : <><p>{o.noLink}</p><div className="dg-acts"><Link className="ln-btn ln-btn-pink" href="/user/photographer/profile">{w.done}</Link></div></>}</Dialog>}
      {c.deleteConfirmClient && <Sure bad title={o.removeAsk(nameOf(c.deleteConfirmClient))} line={o.removeLine} yes={c.deleting ? o.removing : o.yes} busy={c.deleting} onNo={() => c.setDeleteConfirmClient(null)} onYes={() => void c.deleteClient(c.deleteConfirmClient!.id)} />}
    </div></main>
  );
}

function Who({ c, x }: { c: ClientsController; x: Client }) {
  const w = usePeopleWords(), o = w.clients, k = useKitWords(), { t, language } = useLanguage(), { formatPriceIso: money } = useCurrency(), place = [x.location.city, x.location.country].filter(Boolean).join(', ');
  return (
    <Dialog labelledBy="cl-who" wide onClose={() => c.setSelectedClient(null)} closeLabel={k.close}><div className="who-head"><Face name={nameOf(x)} src={x.profileImage} size={84} /><div><h2 id="cl-who">{nameOf(x)}</h2><p>{[place, o.times(x.totalBookings)].filter(Boolean).join(', ')}</p><p><b>{money(x.totalSpent)}</b></p></div></div>
      <div className="ln-acts who-acts"><Link className="ln-btn ln-btn-pink" href={inbox(x)}>{w.write}</Link><button type="button" className="ln-btn ln-btn-line" aria-pressed={x.isFavorite} onClick={() => void c.toggleFavorite(x.id)}>{x.isFavorite ? o.unkeep : o.keep}</button></div>
      {x.bookings.length > 0 && <><h3><Pen text={o.bookings} brand={false} /></h3><ul className="few who-list">{x.bookings.map((b) => <li key={b.id}><p><b>{named(b.eventName) || t(b.eventType)}</b><small>{[b.eventType && t(b.eventType), fmtDay(b.eventDate, language)].filter(Boolean).join(', ')}</small></p><strong>{money(b.totalAmount)}</strong>{open(b.paymentStatus) && <span className="kt-state" data-tone="wait">{o.paidPart(money(b.paidAmount), money(b.totalAmount))}</span>}</li>)}</ul></>}
      {x.tipsAndBonuses.length > 0 && <><h3><Pen text={o.tips} brand={false} /></h3><ul className="few who-list">{x.tipsAndBonuses.map((b) => <li key={b.id}><p><b>{named(b.eventName) || t(b.type === 'tip' ? 'Tip' : 'Bonus')}</b><small>{[t(b.type === 'tip' ? 'Tip' : 'Bonus'), fmtDay(b.date, language)].filter(Boolean).join(', ')}</small>{b.message && <q>{b.message}</q>}</p><strong>{money(b.amount)}</strong></li>)}</ul></>}
      {!!x.review?.rating && <><h3><Pen text={o.review} brand={false} /></h3><Stars n={x.review.rating} /><p className="who-bio">{x.review.reviewText}</p></>}
      <h3>{o.reach}</h3><dl className="kt-facts">{([[o.email, x.email && <a className="ln-text" href={`mailto:${x.email}`}>{x.email}</a>], [o.phone, x.phone && <a className="ln-text" href={`tel:${x.phone}`}>{x.phone}</a>], [o.since, fmtDay(x.joinDate, language)], [o.seen, fmtDay(x.lastActive, language)]] as const).filter(([, v]) => v).map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl></Dialog>
  );
}

const TONE: Record<string, 'wait' | 'good' | 'bad'> = { pending: 'wait', accepted: 'good', confirmed: 'good' };
function Asks({ c }: { c: ClientsController & { bookingError?: string | null } }) {
  const w = usePeopleWords(), a = w.asks, { t, language } = useLanguage(), { formatPriceIso: money } = useCurrency(), [no, setNo] = useState<APIBooking | null>(null);
  if (c.bookingsLoading && !c.bookings.length) return <div role="status" className="ib-wait"><Shape h={120} /><Shape h={120} /></div>;
  if (!c.bookings.length) return <Nothing title={a.none} line={a.noneLine} />;
  return (
    <>{c.bookings.length > 4 && <div className="kt-tools"><Choice value={c.bookingsFilter} onChange={c.setBookingsFilter} label={a.all} options={[['all', a.all], ['pending', a.pending, c.pendingCount || undefined], ['accepted', a.accepted], ['rejected', a.rejected]]} /></div>}{c.bookingError && <p className="wrong" role="alert">{t(c.bookingError)}</p>}
      {!c.filteredBookings.length ? <p className="hm-quiet">{a.none}.</p> : <ul className="folk">{c.filteredBookings.map((b: APIBooking) => { const s = c.getBookingStatus(b), busy = c.processingBookingId === b.id, who = named(c.getBookingClientName(b)); return (
        <li key={b.id} data-ask=""><div className="folk-ask"><b>{who}</b><span>{[b.eventType && t(b.eventType), fmtDay(b.eventDate, language), b.eventTime?.slice(0, 5), b.location || b.address].filter(Boolean).join(', ')}</span>{b.packageName && <span>{a.pack(named(b.packageName))}</span>}{b.notes && <q>{b.notes}</q>}</div><p><strong>{money(c.getBookingAmount(b), c.getBookingCurrency(b))}</strong>{s !== 'pending' && <span className="kt-state" data-tone={TONE[s] ?? 'bad'}>{TONE[s] === 'good' ? a.accepted : a.rejected}</span>}</p>
          {s === 'pending' && <div><button type="button" className="ln-btn ln-btn-2 ln-btn-line" disabled={busy} onClick={() => setNo(b)}>{a.no}</button><button type="button" className="ln-btn ln-btn-2 ln-btn-pink" disabled={busy} onClick={() => void c.acceptBooking(b.id)}>{busy ? a.busy : a.yes}</button></div>}</li>); })}</ul>}
      {no && <Sure bad title={a.sure(named(c.getBookingClientName(no)))} line={a.sureLine} yes={a.no} onNo={() => setNo(null)} onYes={() => { const id = no.id; setNo(null); void c.rejectBooking(id); }} />}</>
  );
}
