'use client';
/**
 * The window in which something is made or changed: an event, an album, a book. The thing itself stands on one side and grows with every
 * answer; on the other side is one question at a time. A phone shows the thing as a band above the question. The way through is a row of
 * names: what is done can be pressed to go back, and when something is only changed every name can be pressed. The button that goes on is
 * always in the same place. Nothing written is thrown away without asking.
 */
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '@/app/context/LanguageContext';
import { guardImageInput, screenFiles } from '@/app/lib/imageQuality';
import { Pen, Sign, type SignName } from '../parts';
import { useMakeWords } from './words';
import './make.css';

type Props = {
  label: string; /** The thing that is being made. */ thing: ReactNode; /** The same in one line, for a phone. */ band: ReactNode; steps?: string[]; step?: number; onStep?: (n: number) => void; /** Something that is changed: every step can be opened. */ open?: boolean; /** Steps where something is missing. */ wrong?: number[];
  title: string; line?: ReactNode; back?: () => void; onClose: () => void; busy?: boolean; /** Something was written that would be lost. */ dirty?: boolean; error?: string | null; foot?: ReactNode; /** Changes with the question, so that it begins at its top. */ turn: string | number; children: ReactNode;
};
export default function Making({ label, thing, band, steps, step = 1, onStep, open = false, wrong = [], title, line, back, onClose, busy = false, dirty = false, error, foot, turn, children }: Props) {
  const w = useMakeWords(), box = useRef<HTMLDivElement>(null), room = useRef<HTMLDivElement>(null), [leaving, setLeaving] = useState(false);
  const leave = () => { if (busy) return; if (dirty && !leaving) setLeaving(true); else onClose(); }, latest = useRef(leave);
  useEffect(() => { latest.current = leave; });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null, was = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; box.current?.focus({ preventScroll: true });
    const keys = (e: KeyboardEvent) => {
      const el = box.current;
      // Another window stands in front: the keys are its own.
      if (!el || e.defaultPrevented || document.querySelector('.dg, .hg')) return;
      if (e.key === 'Escape') { latest.current(); return; }
      if (e.key !== 'Tab') return;
      const all = [...el.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea, summary')].filter((x) => x.offsetParent !== null), at = document.activeElement, first = all[0], last = all[all.length - 1];
      if (!first) { e.preventDefault(); return; }
      if (e.shiftKey && (at === first || at === el)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keys);
    return () => { document.removeEventListener('keydown', keys); document.body.style.overflow = was; opener?.focus?.({ preventScroll: true }); };
  }, []);
  const begun = useRef(false);
  useEffect(() => { if (!begun.current) { begun.current = true; return; } if (room.current) room.current.scrollTop = 0; room.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true }); }, [turn]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="ln mk" data-no-translate="" onMouseDown={(e) => { if (e.target === e.currentTarget) leave(); }}>
      <div ref={box} className="mk-box" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <aside className="mk-side" aria-hidden="true">{thing}</aside>
        <div className="mk-main">
          <header>
            {back ? <button type="button" className="mk-round" onClick={back} disabled={busy} aria-label={w.back}><Sign name="left" /></button> : <span className="mk-round" />}
            <div className="mk-band" aria-hidden="true">{band}</div>
            {steps && !open && <><ol className="mk-trail">{steps.map((x, i) => { const n = i + 1; return (
              <li key={x} data-done={n < step || undefined} data-wrong={wrong.includes(n) || undefined} aria-current={n === step ? 'step' : undefined}>{onStep && n < step ? <button type="button" disabled={busy} onClick={() => onStep(n)}><Sign name="check" size={14} />{x}</button> : <span>{x}</span>}</li>
            ); })}</ol><p className="mk-at"><span className="ln-hear" role="status">{w.at(step, steps.length, steps[step - 1])}</span><span aria-hidden="true">{step} / {steps.length}</span></p></>}
            {steps && open && <nav className="mk-jump" aria-label={w.parts}>{steps.map((x, i) => <button key={x} type="button" aria-current={i + 1 === step ? 'step' : undefined} data-wrong={wrong.includes(i + 1) || undefined} disabled={busy} onClick={() => onStep?.(i + 1)}>{x}</button>)}</nav>}
            <button type="button" className="mk-round mk-x" onClick={leave} disabled={busy} aria-label={w.close}><Sign name="cross" size={18} /></button>
          </header>
          <div ref={room} className="mk-room"><div className="mk-ask" key={turn}><h2 tabIndex={-1}><Pen text={title} brand={false} /></h2>{line && <p className="mk-line">{line}</p>}{children}</div></div>
          {error && !leaving && <p className="mk-wrong" role="alert">{error}</p>}
          {leaving ? <footer className="mk-leave" role="alertdialog" aria-label={w.leave}><p><b>{w.leave}</b><small>{w.leaveLine}</small></p><button type="button" className="ln-btn ln-btn-line" onClick={() => onClose()}>{w.leaveYes}</button><button type="button" className="ln-btn ln-btn-pink" autoFocus onClick={() => setLeaving(false)}>{w.stay}</button></footer>
            : foot && <footer>{foot}</footer>}
        </div>
      </div>
    </div>, document.body);
}

/** A picture of the person's own, often still on this device, so there is nothing to optimise. */
// eslint-disable-next-line @next/next/no-img-element
export const Pic = ({ src, lazy = false }: { src: string; lazy?: boolean }) => <img src={src} alt="" loading={lazy ? 'lazy' : undefined} />;
/** The thing in one line, above the question on a phone. */
export const Band = ({ src, title, line }: { src?: string; title: string; line?: ReactNode }) => <>{src ? <Pic src={src} /> : <i />}<span><b>{title}</b>{line && <small>{line}</small>}</span></>;

/** One of a few answers, as cards or as short words. They behave like radio buttons. */
export function Few<T extends string | number>({ label, value, options, onPick, look = 'cards', disabled, id }: { label: string; value: T | null; options: { value: T; label: ReactNode; note?: ReactNode; sign?: SignName }[]; onPick: (v: T) => void; look?: 'cards' | 'chips'; disabled?: boolean; id?: string }) {
  const group = useId();
  return (
    <div id={id} className={look === 'cards' ? 'mk-cards' : 'ln-chips mk-chips'} role="radiogroup" aria-label={label}>
      {options.map((o) => <label key={String(o.value)} className={look === 'cards' ? 'mk-card' : 'ln-chip mk-chip'}><input type="radio" name={group} disabled={disabled} checked={o.value === value} onChange={() => onPick(o.value)} />{look === 'cards' && o.sign && <Sign name={o.sign} size={24} />}<span>{look === 'cards' ? <b>{o.label}</b> : o.label}{o.note && <small>{o.note}</small>}</span></label>)}
    </div>
  );
}

/** A question inside the question, with what is wrong right under it. */
export function Ask({ name, hint, wrong, free, group = false, children }: { name: string; hint?: ReactNode; wrong?: string | null; /** Nothing has to be written here. */ free?: boolean; /** Holds more than one field, so it is no label. */ group?: boolean; children: ReactNode }) {
  const w = useMakeWords(), inside = <><b>{name}{free && <i> {w.free}</i>}</b>{children}{wrong ? <small className="mk-bad" role="alert">{wrong}</small> : hint && <small>{hint}</small>}</>;
  return group ? <div className="mk-field" role="group" aria-label={name} data-bad={!!wrong || undefined}>{inside}</div> : <label className="mk-field" data-bad={!!wrong || undefined}>{inside}</label>;
}

/** What is missing may stand above or below what is on the screen: bring the first of it into sight. */
export const toWrong = () => { window.setTimeout(() => document.querySelector('.mk .mk-bad')?.closest('.mk-field')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80); };

/** Local pictures as addresses that can be shown, given back when they are no longer needed. */
export function useSeen(files: File[]) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}

/** A place to lay pictures down: pressed, or dropped upon. */
export function Lay({ say, line, many = false, kind, seen, id, disabled, onChange, onFiles }: { say: string; line?: string; many?: boolean; kind: 'cover' | 'delivery'; seen?: string | null; id?: string; disabled?: boolean; /** Either the event, or the files that are good enough. */ onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void; onFiles?: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null), [over, setOver] = useState(false);
  const drop = (e: React.DragEvent) => {
    e.preventDefault(); setOver(false);
    const el = input.current, files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'));
    if (!el || !files.length || disabled) return;
    if (onFiles) { void screenFiles(many ? files : files.slice(0, 1), kind).then((good) => { if (good.length) onFiles(good); }); return; }
    const bag = new DataTransfer(); (many ? files : files.slice(0, 1)).forEach((f) => bag.items.add(f));
    el.files = bag.files; el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  return (
    <label className="mk-lay" data-over={over || undefined} data-seen={!!seen || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
      {seen && <Pic src={seen} />}
      <input ref={input} id={id} type="file" accept="image/*" multiple={many} disabled={disabled} onChange={guardImageInput((e) => { onChange?.(e); if (onFiles && e.target.files?.length) onFiles([...e.target.files]); if (onFiles) e.target.value = ''; }, kind)} />
      <span><Sign name={seen ? 'pen' : 'photo'} size={seen ? 20 : 30} /><b>{say}</b>{line && !seen && <small>{line}</small>}</span>
    </label>
  );
}

const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const monthOf = (iso: string) => { const [y, m] = iso.split('-').map(Number); return new Date(y, m - 1, 1, 12); };
const isDay = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** A month to press a day in. Days that are over cannot be chosen when something new is planned. */
export function Month({ value, min, onPick, label, disabled, id }: { value: string; min?: string; onPick: (iso: string) => void; label: string; disabled?: boolean; id?: string }) {
  const w = useMakeWords(), { language } = useLanguage(), today = isoOf(new Date()), [shown, setShown] = useState(() => monthOf(isDay(value) ? value : today));
  useEffect(() => { if (isDay(value)) setShown(monthOf(value)); }, [value]);
  const y = shown.getFullYear(), m = shown.getMonth(), count = new Date(y, m + 1, 0).getDate(), lead = (shown.getDay() + 6) % 7, turn = (n: number) => setShown(new Date(y, m + n, 1, 12));
  return (
    <div id={id} className="mk-month" role="group" aria-label={label}>
      <p><button type="button" className="mk-round" disabled={disabled || (!!min && shown <= monthOf(min))} onClick={() => turn(-1)} aria-label={w.monthBack}><Sign name="left" size={18} /></button><b aria-live="polite">{shown.toLocaleDateString(language, { month: 'long', year: 'numeric' })}</b><button type="button" className="mk-round" disabled={disabled} onClick={() => turn(1)} aria-label={w.monthNext}><Sign name="right" size={18} /></button></p>
      <div aria-hidden="true">{[1, 2, 3, 4, 5, 6, 7].map((d) => <i key={d}>{new Date(2024, 0, d, 12).toLocaleDateString(language, { weekday: 'short' }).slice(0, 2)}</i>)}</div>
      <div>{Array.from({ length: count }, (_, i) => {
        const d = new Date(y, m, i + 1, 12), s = isoOf(d);
        return <button key={s} type="button" style={i ? undefined : { gridColumnStart: lead + 1 }} disabled={disabled || (!!min && s < min)} aria-pressed={s === value} data-today={s === today || undefined} aria-label={d.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => onPick(s)}>{i + 1}</button>;
      })}</div>
    </div>
  );
}
