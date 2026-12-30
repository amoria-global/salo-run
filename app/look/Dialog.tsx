'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import './dialog.css';

/**
 * A window over the page, for every page that has the shared look: in the middle of a wide screen, risen from the lower edge of a phone.
 * It holds the page still, keeps Tab inside, closes with Escape and gives the focus back. While {@code busy} it cannot be closed, so
 * nobody loses something half done. It stands at the end of the page, whatever opened it: a card with a shadow or a turn would cut it off.
 */
export default function Dialog({ labelledBy, onClose, busy = false, wide = false, side = false, top = false, closeLabel, children }: { labelledBy: string; onClose: () => void; busy?: boolean; wide?: boolean; /** Stands at the right edge, the full height: a basket, a list of filters. */ side?: boolean; /** Stands at the upper edge, the whole screen on a phone: a search, with the keyboard under it. */ top?: boolean; closeLabel: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef({ onClose, busy });
  useEffect(() => { latest.current = { onClose, busy }; });

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null, was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (!box.current?.contains(document.activeElement)) box.current?.focus({ preventScroll: true });
    const keys = (e: KeyboardEvent) => {
      const el = box.current;
      if (!el || e.defaultPrevented) return;
      if (e.key === 'Escape') { if (!latest.current.busy) latest.current.onClose(); return; }
      if (e.key !== 'Tab') return;
      const all = [...el.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea')].filter((x) => x.offsetParent !== null);
      const at = document.activeElement, first = all[0], last = all[all.length - 1];
      if (!first) { e.preventDefault(); return; }
      if (e.shiftKey && (at === first || at === el)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keys);
    return () => { document.removeEventListener('keydown', keys); document.body.style.overflow = was; opener?.focus?.({ preventScroll: true }); };
  }, []);

  return createPortal(
    <div className="ln" data-no-translate=""><div className="dg" data-side={side || undefined} data-top={top || undefined} onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={box} className="dg-box" data-wide={wide || undefined} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
        {children}
        {!busy && (
          <button type="button" className="dg-x" onClick={onClose} aria-label={closeLabel}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="m2 2 12 12M14 2 2 14" /></svg>
          </button>
        )}
      </div>
    </div></div>, document.body);
}
