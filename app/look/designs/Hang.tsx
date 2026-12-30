'use client';
/** A walk past the photos: each one on its own, on a wall in the sun or on a table, the next one already in sight. */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Sign } from '../parts';
import Print from './Print';
import { useDesignWords, type Design } from './designs';
import './designs.css';

export type Shot = { id: string; src?: string; small?: string; caption?: string | null };
/** Only what is near is drawn, so a book of a thousand photos opens as fast as one of ten. */
const NEAR = 4;

export default function Hang({ design, shots, start = 0, name, locked, acts, onClose }: { design: Design; shots: Shot[]; start?: number; name: string; locked: string; /** What can be done with the photo in front. */ acts?: (at: number) => ReactNode; onClose: () => void }) {
  const w = useDesignWords(), box = useRef<HTMLDivElement>(null), [at, setAt] = useState(start), now = useRef(start), last = shots.length - 1;
  const [pull, setPull] = useState(0), grip = useRef<{ x: number; t: number; moved: boolean } | null>(null);
  const go = useCallback((i: number) => { now.current = Math.max(0, Math.min(last, i)); setAt(now.current); }, [last]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, was = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; box.current?.focus({ preventScroll: true });
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(now.current + 1); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(now.current - 1); } else if (e.key === 'Home') go(0); else if (e.key === 'End') go(Infinity); else if (e.key === 'Escape') onClose();
      else if (e.key === 'Tab') { const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')], i = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus(); }
    };
    document.addEventListener('keydown', keys);
    return () => { document.removeEventListener('keydown', keys); document.body.style.overflow = was; before?.focus?.({ preventScroll: true }); };
  }, [go, onClose]);

  const up = (e: PointerEvent) => {
    const g = grip.current; grip.current = null; setPull(0); if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved) { const side = Number((e.target as Element).closest('li')?.dataset.i); if (Number.isFinite(side) && side !== at) go(side); return; }
    if (Math.abs(dx) > 70 || Math.abs(dx) / Math.max(1, performance.now() - g.t) > 0.4) go(at + (dx < 0 ? 1 : -1));
  };
  return (
    <div ref={box} className="ln hg" data-room={design} role="dialog" aria-modal="true" aria-label={name} tabIndex={-1} data-no-translate="">
      <div className="hg-wall" data-pull={pull !== 0 || undefined} onPointerDown={(e) => { if (!e.button) grip.current = { x: e.clientX, t: performance.now(), moved: false }; }}
        onPointerMove={(e) => { const g = grip.current; if (!g) return; const dx = e.clientX - g.x; if (!g.moved && Math.abs(dx) < 7) return; if (!g.moved) { g.moved = true; e.currentTarget.setPointerCapture(e.pointerId); } setPull((at === 0 && dx > 0) || (at === last && dx < 0) ? dx / 4 : dx); }} onPointerUp={up} onPointerCancel={() => { grip.current = null; setPull(0); }}>
        <ul style={{ translate: `${pull}px 0` }}>
          {shots.map((s, i) => Math.abs(i - at) <= NEAR && (
            <li key={s.id} data-i={i} data-at={i === at || undefined} aria-hidden={i !== at} style={{ '--off': i - at } as CSSProperties}>
              <Print design={design} src={s.src ?? s.small} alt={s.caption ?? ''} caption={s.caption} eager onError={(e) => { if (s.small && e.currentTarget.src !== s.small) e.currentTarget.src = s.small; }}><Sign name="lock" size={30} />{locked}</Print>
              {design !== 'instant' && s.caption && <p>{s.caption}</p>}
            </li>
          ))}
        </ul>
      </div>
      <div className="hg-bar">
        <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label={w.before}><Sign name="left" size={22} /></button>
        <p role="status">{w.of(at + 1, shots.length)}</p>
        <button type="button" onClick={() => go(at + 1)} disabled={at >= last} aria-label={w.next}><Sign name="right" size={22} /></button>
        {acts && <span className="hg-acts">{acts(at)}</span>}
      </div>
      <button type="button" className="hg-x" onClick={onClose} aria-label={w.close}><Sign name="cross" size={22} /></button>
    </div>
  );
}
