import { useEffect, useRef, type RefObject } from 'react';

/** Something small is open over the window (a list, a calendar): Escape and Tab belong to it. */
function pickerOpen(): boolean {
  try { return !!document.querySelector(CSS.supports('selector(select:open)') ? 'select:open, :popover-open' : ':popover-open'); } catch { return false; /* a browser that knows neither */ }
}

/** Takes the focus and gives it back, keeps Tab inside, and closes with Escape unless the window has to go by itself. */
export function useWindow(box: RefObject<HTMLElement | null>, close: () => void, still = false) {
  const latest = useRef({ close, still });
  useEffect(() => { latest.current = { close, still }; });
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    const keys = (e: KeyboardEvent) => {
      const el = box.current;
      if (!el || e.defaultPrevented || pickerOpen() || el.parentElement?.querySelector('[data-over]')) return;
      if (e.key === 'Escape') { if (!latest.current.still) { e.preventDefault(); latest.current.close(); } return; }
      if (e.key !== 'Tab') return;
      const all = [...el.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]')].filter((x) => x.offsetParent !== null), at = document.activeElement, first = all[0], last = all[all.length - 1];
      if (!first) { e.preventDefault(); return; }
      if (e.shiftKey && (at === first || at === el)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keys, true);
    return () => { document.removeEventListener('keydown', keys, true); opener?.focus?.({ preventScroll: true }); };
  }, [box]);
}
