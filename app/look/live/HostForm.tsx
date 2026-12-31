'use client';
/** Making an event to stream oneself: the poster, the day, and who may watch. Checks and saving stay in hosted-events.tsx. */
import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import type { HostFormErrors } from '@/lib/hosting/hostedEvents';
import { isWedding, sayFor } from '@/lib/wishes/naming';
import Making, { Ask, Band, Few, Lay, Month, toWrong, useSeen } from '../make/Making';
import Poster from '../make/Poster';
import { useMakeWords } from '../make/words';
import { named } from '../parts';
import { useLiveWords } from './words';

export type HostFormView = {
  title: string; setTitle: (v: string) => void; category: string; /** What the server offers. */ categories: string[]; setCategory: (v: string) => void; cover: File | null; pickCover: (file: File) => void; date: string; min: string; setDate: (v: string) => void; time: string; setTime: (v: string) => void; paid: boolean; setPaid: (v: boolean) => void; mayPaid: boolean; price: string; setPrice: (v: string) => void;
  keep: { host: string; platform: string; each: number } | null; place: string; setPlace: (v: string) => void; about: string; setAbout: (v: string) => void; /** May people send wishes? Nothing is chosen for them. */ wish: boolean | null; setWish: (v: boolean) => void; places: ReactNode; errors: HostFormErrors; busy: boolean; failure: string | null; saved: boolean; profile: string; submit: (goLive: boolean) => void; close: () => void;
};
const HOURS = ['14:00', '16:00', '18:00', '19:00', '20:00', '21:00'];

export default function HostForm(p: HostFormView) {
  const w = useLiveWords(), f = w.form, words = useMakeWords(), m = words.event, { t, language } = useLanguage(), [step, setStep] = useState(1), [tried, setTried] = useState<number[]>([]), files = useMemo(() => (p.cover ? [p.cover] : []), [p.cover]), seen = useSeen(files)[0], label = f.title.replace(/[{}]/g, ''), about = { title: p.title, category: p.category || 'Live show' }, say = sayFor(about), invite = isWedding(about) ? m.wishes : m.moments;
  // What is missing is said on the step where it can be put right.
  const e = p.errors, need = { cover: p.cover ? '' : m.need.cover, title: p.title.trim() ? '' : m.need.title, category: p.category ? '' : m.need.category, date: p.date ? '' : m.need.eventDate }, wrong = [!!(need.cover || need.title || need.category), !!(need.date || e.date || e.startTime), !!(e.price || e.wishInvites)], shows = (n: number) => tried.includes(n);
  const next = () => { if (wrong[step - 1]) { setTried([...tried, step]); toWrong(); } else setStep(step + 1); };
  const send = (live: boolean) => { const bad = wrong.slice(0, 2).indexOf(true); if (bad >= 0) { setTried([1, 2]); setStep(bad + 1); return; } p.submit(live); };
  const d = p.date ? new Date(`${p.date}T12:00`).toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  return (
    <Making label={label} thing={<Poster src={seen} title={named(p.title)} day={p.date} time={p.time} place={p.place.trim() ? named(p.place) : m.live} price={p.paid ? p.price : m.gratis} />} band={<Band src={seen} title={named(p.title) || label} line={d} />}
      steps={[m.steps.look, m.steps.day, m.steps.guests]} step={step} onStep={setStep} wrong={wrong.flatMap((x, i) => (x && shows(i + 1) ? [i + 1] : []))} title={[f.title, m.day, m.guests][step - 1]} line={[f.line, m.dayLine, f.ask][step - 1]} back={step > 1 ? () => setStep(step - 1) : undefined}
      onClose={p.close} busy={p.busy} dirty={!!p.title.trim() || !!p.cover} error={p.failure ? `${t(p.failure)} ${p.saved ? f.saved : ''}`.trim() : null} turn={step}
      foot={step < 3 ? <><p /><button type="button" className="ln-btn ln-btn-pink" onClick={next}>{words.next}</button></> : <><button type="button" className="ln-btn ln-btn-line" disabled={p.busy} onClick={() => send(false)}>{f.later}</button><button type="button" className="ln-btn ln-btn-pink" disabled={p.busy} onClick={() => send(true)}>{p.busy ? f.working : p.failure && p.saved ? f.retry : f.now}</button></>}>
      {step === 1 && <>
        <div className="mk-field" data-bad={(shows(1) && !!need.cover) || undefined}><Lay kind="cover" say={seen ? f.change : f.cover} line={f.coverLine} seen={seen} disabled={p.busy} onFiles={(x) => p.pickCover(x[0])} />{shows(1) && need.cover && <small className="mk-bad" role="alert">{need.cover}</small>}</div>
        <Ask name={f.name} wrong={shows(1) ? need.title : null}><input className="mk-big" value={p.title} maxLength={120} disabled={p.busy} placeholder={f.nameLike} onChange={(x) => p.setTitle(x.target.value)} /></Ask>
        <Ask name={m.kind} wrong={shows(1) ? need.category : null} group><Few look="chips" label={m.kind} value={p.category || null} disabled={p.busy} onPick={p.setCategory} options={p.categories.map((c) => ({ value: c, label: t(c) }))} /></Ask>
        <Ask name={f.about} free><textarea rows={3} value={p.about} disabled={p.busy} onChange={(x) => p.setAbout(x.target.value)} /></Ask>
      </>}
      {step === 2 && <>
        <Ask name={f.day} wrong={e.date ? t(e.date) : shows(2) ? need.date : null} group><Month label={f.day} value={p.date} min={p.min} disabled={p.busy} onPick={p.setDate} /></Ask>
        <Ask name={f.time} wrong={e.startTime ? t(e.startTime) : null} group><div className="mk-time">{HOURS.map((h) => <button key={h} type="button" className="ln-chip" aria-pressed={p.time === h} disabled={p.busy} onClick={() => p.setTime(p.time === h ? '' : h)}>{h}</button>)}<input type="time" aria-label={f.time} value={p.time} disabled={p.busy} onChange={(x) => p.setTime(x.target.value)} /></div></Ask>
        <Ask name={f.where} free><input value={p.place} disabled={p.busy} onChange={(x) => p.setPlace(x.target.value)} /></Ask>
      </>}
      {step === 3 && <>
        <Ask name={f.ticket} group><Few label={f.ticket} value={p.paid ? 'paid' : 'free'} disabled={p.busy} onPick={(v) => { if (v === 'free' || p.mayPaid) p.setPaid(v === 'paid'); }} options={[{ value: 'free', label: w.free, note: f.freeLine, sign: 'people' }, { value: 'paid', label: w.paid, note: f.paidLine, sign: 'money' }]} /></Ask>
        {!p.mayPaid && <p className="mk-tip">{f.verify} <Link className="ln-text" href={p.profile}>{f.verifyGo}</Link></p>}
        {p.paid && <Ask name={f.price} wrong={e.price ? t(e.price) : null} hint={p.keep ? f.keep(p.keep.host, Math.round(p.keep.each).toLocaleString(language), p.keep.platform) : undefined}><input className="mk-sum" inputMode="decimal" value={p.price} disabled={p.busy} placeholder={f.priceLike} onChange={(x) => p.setPrice(x.target.value)} /></Ask>}
        <Ask name={invite} wrong={e.wishInvites ? say(m.need.wishInvites) : null} group><Few label={invite} value={p.wish === null ? null : p.wish ? 'yes' : 'no'} disabled={p.busy} onPick={(v) => p.setWish(v === 'yes')} options={[{ value: 'yes', label: m.wishesYes, note: m.wishesYesLine, sign: 'gift' }, { value: 'no', label: m.wishesNo, note: say(m.wishesNoLine) }]} /></Ask><details className="mk-more"><summary>{m.places}</summary><div data-translate="">{p.places}</div></details>
      </>}
    </Making>
  );
}
