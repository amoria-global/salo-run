'use client';
/**
 * One photo, as large as the screen. A finger moves it to the next one, pulls it down to close it, or presses twice to look closer. The
 * buttons lie where a thumb is. The neighbours are fetched beforehand, so the next photo is there when it is asked for.
 */
import { useCallback, useEffect, useRef, useState, type PointerEvent as Point, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Sign } from '../parts';
import { usePhotoWords } from './words';
import './viewer.css';

export type Shot = { url: string; thumb?: string; caption?: string | null };

export default function Viewer({ shots, at, onMove, onClose, acts }: { shots: Shot[]; at: number; onMove: (i: number) => void; onClose: () => void; /** Buttons for the photo that is shown. */ acts?: ReactNode }) {
  const w = usePhotoWords(), box = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null), hold = useRef<{ x: number; y: number; t: number; axis?: 'x' | 'y'; px: number; py: number } | null>(null), tap = useRef(0);
  const [pull, setPull] = useState({ x: 0, y: 0 }), [close, setClose] = useState<{ x: number; y: number } | null>(null), [ready, setReady] = useState(false), n = shots.length, shot = shots[at];
  const go = useCallback((d: 1 | -1) => { const to = at + d; if (to < 0 || to >= n) return; setClose(null); setReady(false); onMove(to); }, [at, n, onMove]);
  const latest = useRef({ go, onClose }); useEffect(() => { latest.current = { go, onClose }; });

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, was = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; box.current?.focus();
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') latest.current.go(1); else if (e.key === 'ArrowLeft') latest.current.go(-1); else if (e.key === 'Escape') latest.current.onClose();
      else if (e.key === 'Tab') { const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')], i = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus(); } else return;
      e.stopPropagation();
    };
    document.addEventListener('keydown', keys, true);
    return () => { document.removeEventListener('keydown', keys, true); document.body.style.overflow = was; before?.focus?.(); };
  }, []);
  useEffect(() => { for (const i of [at + 1, at - 1, at + 2]) if (shots[i]?.url) new Image().src = shots[i].url; strip.current?.children[at - Math.max(0, at - 30)]?.scrollIntoView({ block: 'nearest', inline: 'center' }); if (img.current?.complete) setReady(true); }, [at, shots]);

  const down = (e: Point<HTMLDivElement>) => { if (e.button || (e.target as Element).closest('button, a')) return; hold.current = { x: e.clientX, y: e.clientY, t: performance.now(), px: close?.x ?? 0, py: close?.y ?? 0 }; e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (e: Point) => {
    const h = hold.current; if (!h) return;
    const dx = e.clientX - h.x, dy = e.clientY - h.y;
    if (close) { setClose({ x: h.px + dx, y: h.py + dy }); return; }
    h.axis ??= Math.abs(dx) > 9 ? 'x' : Math.abs(dy) > 9 ? 'y' : undefined;
    if (h.axis === 'x') setPull({ x: dx * ((dx > 0 && at === 0) || (dx < 0 && at === n - 1) ? 0.25 : 1), y: 0 }); else if (h.axis === 'y') setPull({ x: 0, y: Math.max(0, dy) });
  };
  const up = (e: Point) => {
    const h = hold.current; hold.current = null; if (!h) return;
    const dx = e.clientX - h.x, dy = e.clientY - h.y, fast = performance.now() - h.t < 260;
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      const now = performance.now();
      if (now - tap.current < 320) { const r = img.current?.getBoundingClientRect(); setClose(close || !r ? null : { x: (r.left + r.width / 2 - e.clientX) * 1.3, y: (r.top + r.height / 2 - e.clientY) * 1.3 }); tap.current = 0; } else tap.current = now;
      if (e.target === e.currentTarget && !close) onClose();
    } else if (!close) { if (h.axis === 'x' && (Math.abs(dx) > innerWidth * 0.22 || (fast && Math.abs(dx) > 40))) go(dx < 0 ? 1 : -1); else if (h.axis === 'y' && (dy > 130 || (fast && dy > 60))) onClose(); }
    setPull({ x: 0, y: 0 });
  };
  if (!shot) return null;
  const from = Math.max(0, at - 30);
  return createPortal(
    <div ref={box} className="ln vw" role="dialog" aria-modal="true" aria-label={`${w.viewer} ${w.of2(at + 1, n)}`} tabIndex={-1} data-no-translate="" style={{ '--fade': Math.min(0.7, pull.y / 500) } as React.CSSProperties}>
      <div className="vw-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { hold.current = null; setPull({ x: 0, y: 0 }); }}>
        {shot.thumb && !ready && <img key={`t${at}`} className="vw-soon" src={shot.thumb} alt="" aria-hidden="true" />}
        <img ref={img} key={at} src={shot.url} alt={shot.caption ?? ''} draggable={false} data-near={close ? '' : undefined} data-held={pull.x || pull.y || (close && hold.current) ? '' : undefined} onLoad={() => setReady(true)} style={{ transform: close ? `translate(${close.x}px, ${close.y}px) scale(2.3)` : `translate(${pull.x}px, ${pull.y}px) scale(${1 - pull.y / 1600})`, opacity: ready ? 1 : 0 }} />
      </div>
      <button type="button" className="vw-side" data-way="l" disabled={at === 0} onClick={() => go(-1)} aria-label={w.before}><Sign name="left" size={24} /></button><button type="button" className="vw-side" data-way="r" disabled={at === n - 1} onClick={() => go(1)} aria-label={w.after}><Sign name="right" size={24} /></button>
      <header><p role="status">{w.of2(at + 1, n)}</p><button type="button" onClick={onClose} aria-label={w.close}><Sign name="cross" size={22} /></button></header>
      <footer>{shot.caption && <p>{shot.caption}</p>}{acts && <div className="ln-acts">{acts}</div>}
        {n > 1 && <div ref={strip} className="vw-strip">{shots.slice(from, at + 31).map((s, k) => { const i = from + k; return <button key={i} type="button" aria-label={`${w.viewer} ${i + 1}`} aria-current={i === at || undefined} onClick={() => { setClose(null); setReady(false); onMove(i); }}><img src={s.thumb ?? s.url} alt="" loading="lazy" /></button>; })}</div>}</footer>
    </div>, document.body);
}
