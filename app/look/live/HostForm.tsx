'use client';
/** Making an event to stream oneself. The picture comes first, because it is what people see. Checks and saving stay in hosted-events.tsx. */
import Link from 'next/link';
import { useEffect, useId, useState, type ReactNode } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import type { HostFormErrors } from '@/lib/hosting/hostedEvents';
import Dialog from '../Dialog';
import { Pen } from '../parts';
import { useLiveWords } from './words';
import './live.css';

export type HostFormView = {
  title: string; setTitle: (v: string) => void; cover: File | null; pickCover: (e: React.ChangeEvent<HTMLInputElement>) => void; date: string; min: string; setDate: (v: string) => void; time: string; setTime: (v: string) => void; paid: boolean; setPaid: (v: boolean) => void; mayPaid: boolean; price: string; setPrice: (v: string) => void;
  keep: { host: string; platform: string; each: number } | null; place: string; setPlace: (v: string) => void; about: string; setAbout: (v: string) => void; wishes: ReactNode; places: ReactNode; errors: HostFormErrors; busy: boolean; failure: string | null; saved: boolean; profile: string; submit: (goLive: boolean) => void; close: () => void;
};

export default function HostForm(p: HostFormView) {
  const w = useLiveWords(), f = w.form, { t, language } = useLanguage(), id = useId(), [seen, setSeen] = useState<string | null>(null);
  useEffect(() => { if (!p.cover) { setSeen(null); return; } const u = URL.createObjectURL(p.cover); setSeen(u); return () => URL.revokeObjectURL(u); }, [p.cover]);
  const bad = (m?: string) => (m ? <small className="fld-bad" role="alert">{t(m)}</small> : null);
  return (
    <div className="ln" data-no-translate=""><Dialog labelledBy={id} wide onClose={p.close} busy={p.busy} closeLabel={w.close}><h2 id={id}><Pen text={f.title} brand={false} /></h2><p>{f.line}</p>
      <form className="hostf" onSubmit={(e) => { e.preventDefault(); p.submit(true); }}>
        <label className="hostf-pic" data-bad={!!p.errors.cover || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {seen && <img src={seen} alt="" />}<input type="file" accept="image/*" disabled={p.busy} onChange={p.pickCover} /><span><b>{seen ? f.change : f.cover}</b>{!seen && <small>{f.coverLine}</small>}</span></label>{bad(p.errors.cover)}
        <label className="fld">{f.name}<input value={p.title} maxLength={120} disabled={p.busy} placeholder={f.nameLike} aria-invalid={!!p.errors.title} onChange={(e) => p.setTitle(e.target.value)} />{bad(p.errors.title)}</label>
        <div className="hostf-two"><label className="fld">{f.day}<input type="date" min={p.min} value={p.date} disabled={p.busy} aria-invalid={!!p.errors.date} onChange={(e) => p.setDate(e.target.value)} />{bad(p.errors.date)}</label><label className="fld">{f.time}<input type="time" value={p.time} disabled={p.busy} aria-invalid={!!p.errors.startTime} onChange={(e) => p.setTime(e.target.value)} />{bad(p.errors.startTime)}</label></div>
        <fieldset className="wd-pick"><legend>{f.ticket}</legend>{([[false, w.free, f.freeLine], [true, w.paid, f.paidLine]] as const).map(([v, a, b]) => <label key={a} data-off={(v && !p.mayPaid) || undefined}><input type="radio" name={`${id}t`} checked={p.paid === v} disabled={p.busy || (v && !p.mayPaid)} onChange={() => p.setPaid(v)} /><span><b>{a}</b><small>{b}</small></span></label>)}</fieldset>
        {!p.mayPaid && <p className="ln-fine">{f.verify} <Link className="ln-text" href={p.profile}>{f.verifyGo}</Link></p>}
        {p.paid && <label className="fld">{f.price}<input inputMode="decimal" value={p.price} disabled={p.busy} placeholder={f.priceLike} aria-invalid={!!p.errors.price} onChange={(e) => p.setPrice(e.target.value)} />{bad(p.errors.price)}{p.keep && <small>{f.keep(p.keep.host, Math.round(p.keep.each).toLocaleString(language), p.keep.platform)}</small>}</label>}
        <div data-translate="">{p.wishes}{p.places}</div>
        <details className="wd-love"><summary>{f.more}</summary><label className="fld">{f.where}<input value={p.place} disabled={p.busy} onChange={(e) => p.setPlace(e.target.value)} /></label><label className="fld kt-field">{f.about}<textarea rows={3} value={p.about} disabled={p.busy} onChange={(e) => p.setAbout(e.target.value)} /></label></details>
        <p className="ln-fine">{f.ask}</p>{p.failure && <p className="wrong" role="alert">{t(p.failure)} {p.saved && f.saved}</p>}
        <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={p.busy} onClick={() => p.submit(false)}>{f.later}</button><button type="submit" className="ln-btn ln-btn-pink" disabled={p.busy}>{p.busy ? f.working : p.failure && p.saved ? f.retry : f.now}</button></div>
      </form></Dialog></div>
  );
}
