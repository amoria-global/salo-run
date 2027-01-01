'use client';
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { currencyFlagSrc } from '@/lib/currencyFlag';
import './menu.css';

/** One choice: a word alone, or the value with what stands on the screen. `code` is the currency when the value is not its code. */
export type Choice = string | { value: string; label?: string; code?: string };
interface Row { value: string; label: string; code: string }
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const FIRST = ['RWF', 'USD', 'EUR'];
const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function Flag({ code }: { code: string }) {
  const src = currencyFlagSrc(code);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" width={27} height={19} /> : <i aria-hidden="true" />;
}

/**
 * The menu of the platform. A browser draws its own grey list for a select field, without flags, and an iPhone its own wheel, so this is
 * a button with our list: the same everywhere. The arrows, Home, End and the first letters walk in it, Enter takes, Escape closes. The
 * focus stays on the button, so a window that keeps the focus inside keeps working.
 * With `money` every row carries the real flag and the name of the currency, the three most used first, then by letter.
 */
export default function Menu({ value, onChange, options, label, money, disabled, on, id }: {
  value: string; onChange: (value: string) => void; options: readonly Choice[];
  /** Says what is chosen here, where no visible label surrounds the menu. */ label?: string;
  money?: boolean; disabled?: boolean; /** Marks the button, for a filter that is in use. */ on?: boolean; id?: string;
}) {
  const locale = useLanguage().language, auto = useId(), field = useRef<HTMLButtonElement>(null), box = useRef<HTMLDivElement>(null), typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false), [at, setAt] = useState(0);
  const rows = useMemo<Row[]>(() => {
    const all = options.map((o) => typeof o === 'string' ? { value: o, label: o, code: o } : { value: o.value, label: o.label ?? o.value, code: o.code ?? o.value });
    const rank = (r: Row) => { const i = FIRST.indexOf(r.code); return i < 0 ? FIRST.length : i; };
    return money ? all.sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label)) : all;
  }, [options, money]);
  const chosen = rows.find((r) => r.value === value);
  const names = useMemo(() => { try { return open && money ? new Intl.DisplayNames([locale], { type: 'currency' }) : null; } catch { return null; } }, [open, money, locale]);
  const nameOf = (code: string) => { try { const n = names?.of(code); return n && n !== code ? n.charAt(0).toUpperCase() + n.slice(1) : ''; } catch { return ''; } };

  const show = () => {
    if (disabled) return;
    setAt(Math.max(0, rows.findIndex((r) => r.value === value)));
    // A browser without popovers still gets the list: it then stands over the page by its style alone.
    if (box.current?.showPopover && !box.current.matches(':popover-open')) box.current.showPopover();
    setOpen(true);
  };
  const close = () => { if (box.current?.hidePopover && box.current.matches(':popover-open')) box.current.hidePopover(); setOpen(false); };
  const take = (r: Row | undefined) => { close(); field.current?.focus({ preventScroll: true }); if (r && r.value !== value) onChange(r.value); };

  // Under the button, or over it when there is more room there. It follows when the page moves.
  useBeforePaint(() => {
    const el = box.current, f = field.current;
    if (!open || !el || !f) return;
    const place = () => {
      const r = f.getBoundingClientRect(), under = window.innerHeight - r.bottom - 14, over = r.top - 14, up = under < 220 && over > under;
      el.style.setProperty('--least', `${r.width}px`);
      el.style.setProperty('--most', `${Math.max(140, Math.min(352, up ? over : under))}px`);
      const left = r.left + r.width / 2 > window.innerWidth / 2 ? r.right - el.offsetWidth : r.left;
      el.style.setProperty('--left', `${Math.max(12, Math.min(left, window.innerWidth - el.offsetWidth - 12))}px`);
      el.style.setProperty('--top', `${up ? Math.max(8, r.top - el.offsetHeight - 6) : r.bottom + 6}px`);
    };
    place();
    const moved = (e: Event) => { if (!el.contains(e.target as Node)) place(); };
    const away = (e: Event) => { if (!el.contains(e.target as Node) && !f.contains(e.target as Node)) close(); };
    window.addEventListener('scroll', moved, true); window.addEventListener('resize', place); document.addEventListener('pointerdown', away);
    return () => { window.removeEventListener('scroll', moved, true); window.removeEventListener('resize', place); document.removeEventListener('pointerdown', away); };
  }, [open]);
  useEffect(() => { if (open) box.current?.querySelector<HTMLElement>('[data-at]')?.scrollIntoView?.({ block: 'nearest' }); }, [open, at]);

  const key = (e: KeyboardEvent) => {
    const go = (i: number) => { e.preventDefault(); if (open) setAt(Math.max(0, Math.min(rows.length - 1, i))); else show(); };
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at - 1);
    else if (open && e.key === 'Home') go(0);
    else if (open && e.key === 'End') go(rows.length - 1);
    else if (open && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); take(rows[at]); }
    // The window around the menu must not close with it.
    else if (open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (open && e.key === 'Tab') close();
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const now = Date.now(), t = typed.current; t.text = now - t.at < 800 ? t.text + e.key : e.key; t.at = now;
      const i = rows.findIndex((r) => plain(r.label).startsWith(plain(t.text)));
      if (i >= 0) { e.preventDefault(); if (!open) show(); setAt(i); }
    }
  };

  return (
    <>
      <button ref={field} id={id} type="button" role="combobox" className="pk ck-keep-radius" data-money={money || undefined} data-on={on || undefined} aria-label={label ? `${label}: ${chosen?.label ?? ''}` : undefined}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={auto} aria-activedescendant={open ? `${auto}-${at}` : undefined} disabled={disabled} onClick={() => (open ? close() : show())} onKeyDown={key}>
        {money && chosen && <Flag code={chosen.code} />}<span>{chosen?.label ?? ' '}</span>
      </button>
      {/* It stands inside the label of its field, so a press in it must not press the button again. */}
      <div ref={box} id={auto} popover="manual" role="listbox" aria-label={label} className="pk-pop" data-open={open || undefined} onClick={(e) => e.preventDefault()}>
        {open && rows.map((r, i) => (
          <div key={r.value} id={`${auto}-${i}`} role="option" aria-selected={r.value === value} data-at={i === at || undefined} data-none={r.value === '' || undefined} onPointerMove={() => { if (i !== at) setAt(i); }} onClick={(e) => { e.stopPropagation(); e.preventDefault(); take(r); }}>
            {money && <Flag code={r.code} />}<b>{r.label}</b>{money && <small>{nameOf(r.code)}</small>}
          </div>
        ))}
      </div>
    </>
  );
}
