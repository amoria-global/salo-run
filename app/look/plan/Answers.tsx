'use client';
/**
 * The photographers who said yes, one of them close up, and the price that is agreed on. Which package, which sum and what the server is told
 * is decided in CandidatesShortlistModal; this shows it. A sum is always in its own money, and one the server changed is said out loud.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CountdownText } from '@/app/components/hybrid/hybridUi';
import { useLanguage } from '@/app/context/LanguageContext';
import { SMART_TIER_ORDER, TIER_META, smartTierOf, type CandidateSummary, type CandidatesOverview } from '@/app/lib/hybridBooking';
import type { PricedPackageItem } from '@/app/lib/offerPresentation';
import Dialog from '../Dialog';
import { Missing, Pen, Shape, Sign, named, priced } from '../parts';
import { Face } from '../talk/Inbox';
import { useAnswerWords } from './answersWords';
import './plan.css';

type Charge = { amount: number | null; currency: string; isSuggestedPackage: boolean; packageName?: string };
export type AnswersState = {
  loading: boolean; data: CandidatesOverview | null; error: string; retry: () => void; title: string; line: string; isBooked: boolean; budget: number | null; charge: (c: CandidateSummary) => Charge; pageOf: (c: CandidateSummary) => string;
  detail: CandidateSummary | null; setDetail: (c: CandidateSummary | null) => void; choosing: CandidateSummary | null; choose: (c: CandidateSummary) => void; stop: () => void;
  packages: PricedPackageItem[]; loadingPackages: boolean; /** The photographer said yes to the client's own price. Otherwise nobody may hold them to it. */ offerAccepted: boolean; suggestedId: string | null; nearestId: string | null; pick: string; setPick: (id: string) => void; agreed: { amount: number | null; currency: string }; firsts: number[]; first: number; setFirst: (n: number) => void; confirm: () => void; busy: boolean;
  booked: { name: string; percent: number; due: number | null; currency: string; expected: number | null; expectedCurrency: string; pay: () => void } | null; openEvent: () => void; repost?: () => void; direct?: () => void; switching: boolean; close: () => void;
};
const FEW = 4, nameOf = (c: CandidateSummary) => named(c.name || c.photographerName);
/** Whether the server asks for something else than the window promised. A franc of rounding is no difference. */
export const differs = (b: { due: number | null; currency: string; expected: number | null; expectedCurrency: string }) => b.due != null && b.expected != null && (b.currency !== b.expectedCurrency || Math.abs(b.due - b.expected) > 1);

export default function Answers({ s }: { s: AnswersState }) {
  const w = useAnswerWords(), { t, language } = useLanguage(), id = useId(), top = useRef<HTMLDivElement>(null), [open, setOpen] = useState<string[]>([]), money = (n: number | null, c: string) => priced(n, c, language), list = s.data?.candidates ?? [], active = (s.data?.matchStatus ?? '').toUpperCase() === 'ACTIVE';
  const where = s.booked ? 'booked' : s.choosing ? 'price' : s.detail ? 'one' : 'all';
  useEffect(() => { top.current?.closest('.dg')?.scrollTo({ top: 0 }); }, [where]);
  const face = (c: CandidateSummary, big = false) => <Face name={nameOf(c)} src={c.profilePicture || c.avatar} size={big ? 96 : 62} />;
  const kind = (c: CandidateSummary) => [c.photographerType === 'STUDIO' ? w.studio : w.single, c.primarySpecialty && t(c.primarySpecialty), c.distanceLabel || named(c.city)].filter(Boolean).join(', ');
  const cost = (c: CandidateSummary) => { const x = s.charge(c); return x.amount == null ? null : <p className="an-cost"><b>{money(x.amount, x.currency)}</b>{x.isSuggestedPackage ? w.suggests(x.packageName ? named(x.packageName) : '') : w.takes}</p>; };
  const shell = (title: string, inside: ReactNode, wide = true) => <Dialog labelledBy={id} wide={wide} busy={s.busy} onClose={s.close} closeLabel={w.close}><div ref={top} className="an"><h2 id={id}><Pen text={title} brand={false} /></h2>{inside}</div></Dialog>;
  const wrong = s.error && <p className="wrong" role="alert">{t(s.error) || w.bad}</p>;

  if (s.booked) { const b = s.booked, sum = money(b.due, b.currency); return shell(w.done(named(b.name)), <>{differs(b) && <p className="wrong" role="alert">{w.other(money(b.expected, b.expectedCurrency), sum)}</p>}<p>{b.due != null ? w.donePay(b.percent, sum) : w.about}</p><p className="ln-fine">{w.safe}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-pink" onClick={b.pay}>{w.pay}</button></div></>, false); }

  if (s.choosing) {
    const c = s.choosing, own = s.budget != null && s.budget > 0, bare = (p: PricedPackageItem) => [p.durationHours && w.hours(p.durationHours), p.includedPhotos && w.photos(p.includedPhotos), p.includedVideos && w.videos(p.includedVideos), p.deliveryDays && w.days(p.deliveryDays)].filter(Boolean).join(', '), first = s.agreed.amount != null ? Math.round((s.agreed.amount * s.first) / 100) : null;
    const row = (key: string, name: string, sum: string, line: string, marks: string[], shut = false) => <label key={key} className="an-row" data-shut={shut || undefined}><input type="radio" name="an-price" disabled={shut} checked={s.pick === key} onChange={() => s.setPick(key)} /><span><b>{name}</b>{line && <small>{line}</small>}{marks.length > 0 && <em>{marks.join('. ')}</em>}</span><strong>{sum}</strong></label>;
    return shell(w.price, <>
      <div className="an-who">{face(c)}<p><b>{nameOf(c)}</b>{w.priceLine}</p></div>
      <fieldset className="an-prices"><legend className="ln-hear">{w.price.replace(/[{}]/g, '')}</legend>
        {s.loadingPackages ? <Shape h={120} /> : s.packages.map((p) => row(p.id, named(p.name), p.price != null ? money(p.price, p.currency ?? 'RWF') : '', bare(p), [p.id === s.suggestedId ? w.suggested : '', p.id === s.nearestId ? w.near : ''].filter(Boolean)))}
        {!s.loadingPackages && !s.packages.length && <p>{w.none}</p>}
        {own && row('CLIENT_OFFER', w.offer, money(s.budget, 'RWF'), s.offerAccepted ? w.offerYes : w.offerNo, [], !s.offerAccepted)}
      </fieldset>
      <fieldset className="an-firsts"><legend>{w.first}</legend>{s.firsts.map((p) => <label key={p}><input type="radio" name="an-first" checked={s.first === p} onChange={() => s.setFirst(p)} /><b>{p} %</b>{s.agreed.amount != null && <span>{money(Math.round((s.agreed.amount * p) / 100), s.agreed.currency)}</span>}<small>{p === 100 ? w.full : w.rest}</small></label>)}</fieldset>
      <p className="ln-fine">{w.safe} {w.about}</p>{wrong}
      <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={s.busy} onClick={s.stop}>{w.cancel}</button><button type="button" className="ln-btn ln-btn-pink" disabled={s.busy || s.loadingPackages} onClick={s.confirm}>{s.busy ? w.going : first != null ? w.go(money(first, s.agreed.currency)) : w.goBare(s.first)}</button></div></>);
  }

  if (s.detail) {
    const c = s.detail, tier = TIER_META[smartTierOf(c)];
    return shell(nameOf(c), <>
      <div className="an-who">{face(c, true)}<div><p><b>{t(tier.label)}</b>{[t(tier.hint), c.matchScore != null ? w.score(c.matchScore) : ''].filter(Boolean).join('. ')}</p><p>{kind(c)}</p>{!!c.rating && <p>{c.rating.toFixed(1)} ({c.reviewCount ?? 0})</p>}{!!c.instagramFollowers && <p>{w.followers(c.instagramFollowers.toLocaleString(language))}</p>}</div></div>
      {c.about && <p>{c.about}</p>}{cost(c)}<p><b>{w.gets}.</b> {c.deliveryPolicy === 'PHOTOGRAPHER_PACKAGE' ? `${w.theirs(c.packageDeliveryDays)} ${c.packageDeliveryDescription ?? ''}` : w.asYou}</p>{wrong}
      <div className="dg-acts"><button type="button" className="ln-text" onClick={() => s.setDetail(null)}><Sign name="left" size={18} />{w.back}</button><a className="ln-btn ln-btn-line" href={s.pageOf(c)} target="_blank" rel="noopener noreferrer" aria-label={`${w.work}, ${w.newTab}`}>{w.work}</a><button type="button" className="ln-btn ln-btn-pink" onClick={() => s.choose(c)}>{w.choose}</button></div></>);
  }

  const d = s.data, counts = d ? [[list.length, w.yes], [d.pendingCount, w.thinking], [d.declinedCount, w.passed], [d.expiredCount + d.noLongerAvailableCount, w.late]].filter(([n]) => (n as number) > 0) as [number, (n: number) => string][] : [];
  const title = !d || list.length ? w.title : s.isBooked ? w.booked : active ? w.waiting : w.over;
  return shell(title, <>
    <p><b>{named(s.title)}</b>{s.line && `, ${s.line.replace(/^\d{4}-\d\d-\d\d/, (d) => new Date(`${d}T12:00`).toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }))}`}</p>
    {counts.length > 0 && <p className="an-counts">{counts.map(([n, say]) => <span key={say(n)}>{say(n)}</span>)}{active && d?.windowExpiresAt && <span>{w.closes} <CountdownText to={d.windowExpiresAt} doneText={w.moment} /></span>}</p>}
    {wrong}
    {!d ? (s.loading ? <><Shape h={110} /><Shape h={110} /></> : <Missing say={w.bad} again={w.again} onAgain={s.retry} />)
      : list.length ? SMART_TIER_ORDER.map((k) => { const all = list.filter((c) => smartTierOf(c) === k), more = open.includes(k), meta = TIER_META[k]; return all.length > 0 && (
        <section key={k} aria-label={t(meta.label)}><h3>{t(meta.label)}</h3><p>{t(meta.hint)}</p>
          <ul className="an-list">{(more ? all : all.slice(0, FEW)).map((c) => <li key={c.candidateId || c.photographerId}><button type="button" aria-label={w.look(nameOf(c))} onClick={() => s.setDetail(c)}>{face(c)}<b>{nameOf(c)}</b><span>{kind(c)}</span>{cost(c)}</button></li>)}</ul>
          {all.length > FEW && <button type="button" className="ln-text" onClick={() => setOpen(more ? open.filter((x) => x !== k) : [...open, k])}>{more ? w.fewer : w.more(all.length - FEW)}</button>}</section>); })
        : s.isBooked ? <><p>{w.bookedLine}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-pink" onClick={s.openEvent}>{w.openEvent}</button></div></>
          : active ? <p>{w.waitingLine(d.pendingCount)}</p>
            : <><p>{d.status === 'MATCHING_FAILED' ? w.overNone : w.overLine} {w.overNext}</p><div className="dg-acts">{s.direct && <button type="button" className="ln-btn ln-btn-line" disabled={s.switching} onClick={s.direct}>{s.switching ? w.switching : w.direct}</button>}{s.repost && <button type="button" className="ln-btn ln-btn-pink" onClick={s.repost}>{w.repost}</button>}</div></>}
  </>);
}
