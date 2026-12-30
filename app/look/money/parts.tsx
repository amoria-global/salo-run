'use client';
/** What the money pages share: sums in type, days as columns, and the list of payments with its pages. */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { Dots, type Deed } from '../kit';
import { Pen, Sign } from '../parts';
import { useMoneyWords } from './words';
import './money.css';

export const Sums = ({ list }: { list: [string, ReactNode][] }) => <dl className="sums">{list.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
export const Title = ({ id, text, children }: { id: string; text: string; children?: ReactNode }) => <header className="hm-head"><h2 id={id}><Pen text={text} brand={false} /></h2>{children}</header>;

/** One column for each day or month. The largest is named in a sentence, every other one by resting on it or with the keyboard. */
export function Columns({ points, format }: { points: { date: string; value: number }[]; format: (n: number) => string }) {
  const w = useMoneyWords(), { language } = useLanguage(), [at, setAt] = useState<number | null>(null), top = Math.max(0, ...points.map((p) => p.value));
  if (!top) return <p className="hm-quiet">{w.quiet}</p>;
  // The server names the days itself ("Mon", "Dec 3", "2026-12-03"); a real date is written out, everything else is kept.
  const name = (p: { date: string }, long = false) => { const d = /^\d{4}-\d{2}/.test(p.date) ? new Date(p.date.length === 7 ? `${p.date}-15T12:00` : `${p.date.slice(0, 10)}T12:00`) : null; return d && !Number.isNaN(+d) ? d.toLocaleDateString(language, long ? { day: 'numeric', month: 'long' } : points.length > 12 ? { day: 'numeric' } : { day: 'numeric', month: 'short' }) : p.date; };
  const best = points.findIndex((p) => p.value === top), on = at ?? best, step = Math.ceil(points.length / 10);
  return (
    <figure className="hm-bars" onPointerLeave={() => setAt(null)}><figcaption role="status">{at === null ? w.best(name(points[best], true), format(top)) : `${name(points[on], true)}: ${format(points[on].value)}`}</figcaption>
      <div style={{ '--n': points.length } as CSSProperties}>{points.map((p, i) => <button key={i} type="button" data-on={on === i || undefined} aria-label={`${name(p, true)}: ${format(p.value)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}><i style={{ height: `${Math.max(p.value ? 5 : 1.5, (p.value / top) * 100)}%` }} />{i % step === 0 && <span>{name(p)}</span>}</button>)}</div></figure>
  );
}

export type Line = { id: string; day: string; name: string; what: string; amount: string; state: string; tone: 'good' | 'wait' | 'bad' | 'blue' | undefined; notes?: string[]; number?: string; main?: Deed & { quiet?: boolean }; deeds: (Deed | false | null | undefined)[]; mark?: boolean; refTo?: React.Ref<HTMLLIElement> };
/** A list that reads like a cash book: the day, what for, the sum. Nothing scrolls sideways on a phone. */
export function Lines({ rows }: { rows: Line[] }) {
  const w = useMoneyWords();
  return (
    <ul className="lines">{rows.map((r) => (
      <li key={r.id} ref={r.refTo} data-mark={r.mark || undefined}>
        <time>{r.day}</time><p><b>{r.name}</b><small>{r.what}</small></p><strong>{r.amount}</strong>
        <p className="lines-state"><span className="kt-state" data-tone={r.tone}>{r.state}</span>{r.notes?.map((n) => <small key={n}>{n}</small>)}</p>
        <div>{r.main && <button type="button" className={`ln-btn ln-btn-2 ${r.main.quiet ? 'ln-btn-line' : 'ln-btn-navy'}`} onClick={r.main.go}>{r.main.word}</button>}<Dots label={w.more([r.name, r.number].filter(Boolean).join(', '))} deeds={r.deeds} /></div>
      </li>))}</ul>
  );
}
export function Pages({ at, of, go }: { /** From 1. */ at: number; of: number; go: (n: number) => void }) {
  const w = useMoneyWords();
  return of < 2 ? null : <nav className="pages" aria-label={w.page(at, of)}><button type="button" className="kt-round" disabled={at <= 1} onClick={() => go(at - 1)} aria-label={w.prev}><Sign name="left" /></button><span aria-current="page">{w.page(at, of)}</span><button type="button" className="kt-round" disabled={at >= of} onClick={() => go(at + 1)} aria-label={w.next}><Sign name="right" /></button></nav>;
}
