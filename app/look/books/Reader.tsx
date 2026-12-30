'use client';
/**
 * The open book. Pages follow the finger, or turn by the arrows, the keys and a press on either side. Two pages lie next to each other on a
 * wide screen, one on a phone. Only the leaves that can be seen exist, so a book of three hundred photos is as light as one of ten.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react';
import type { Pb, PbPhoto } from '@/lib/photobooks';
import { Sign, named } from '../parts';
import { Cover } from './Box';
import { bindingOf, pagesOf, type Page } from './pages';
import { useBookWords } from './words';
import Print from '../designs/Print';
import { Front } from '../designs/Volume';
import type { Design } from '../designs/designs';
import './reader.css';

export default function Reader({ book, design = 'own', line, start = 0, onClose }: { book: Pb; design?: Design; /** What stands small on the cover. */ line?: string; /** The page to open at. */ start?: number; onClose: () => void }) {
  const w = useBookWords(), box = useRef<HTMLDivElement>(null), [single, setSingle] = useState(false), pages = useMemo(() => pagesOf(book), [book]);
  // A leaf is what turns. In the wide book it carries two pages; the cover is the front of the first one.
  const leaves = useMemo(() => (single ? pages.map((p) => [p, null] as const) : Array.from({ length: pages.length / 2 + 1 }, (_, i) => [pages[i * 2 - 1] ?? null, pages[i * 2] ?? null] as const)), [pages, single]);
  const last = leaves.length - 1, [turned, setTurned] = useState(0), [drag, setDrag] = useState<number | null>(null), grip = useRef<{ x: number; t: number; way: 1 | -1; w: number; moved: boolean } | null>(null);
  const leafOf = useCallback((page: number, one: boolean) => (one ? page : Math.ceil(page / 2)), []);

  useEffect(() => {
    const m = window.matchMedia('(max-width: 820px)'), fit = () => setSingle(m.matches);
    fit(); m.addEventListener('change', fit);
    return () => m.removeEventListener('change', fit);
  }, []);
  // It lies closed for a breath, then opens by itself where somebody asked for it.
  useEffect(() => { const t = window.setTimeout(() => setTurned(Math.max(single ? 0 : 1, leafOf(start, single))), 520); return () => window.clearTimeout(t); }, [start, single, leafOf]);
  const turn = useCallback((way: 1 | -1) => setTurned((n) => Math.max(0, Math.min(last, n + way))), [last]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, was = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; box.current?.focus({ preventScroll: true });
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); turn(1); } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turn(-1); } else if (e.key === 'Escape') onClose();
      else if (e.key === 'Tab') { const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled)')], i = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus(); }
    };
    document.addEventListener('keydown', keys);
    return () => { document.removeEventListener('keydown', keys); document.body.style.overflow = was; before?.focus?.(); };
  }, [turn, onClose]);

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    const r = e.currentTarget.getBoundingClientRect(), right = e.clientX > r.left + r.width * (single ? 0.35 : 0.5);
    grip.current = { x: e.clientX, t: performance.now(), way: right ? 1 : -1, w: single ? r.width : r.width / 2, moved: false };
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = grip.current; if (!g) return;
    const dx = e.clientX - g.x;
    if (!g.moved) { if (Math.abs(dx) < 7) return; g.moved = true; g.way = dx < 0 ? 1 : -1; e.currentTarget.setPointerCapture(e.pointerId); }
    if ((g.way === 1 && turned >= last) || (g.way === -1 && turned <= 0)) return;
    setDrag(Math.max(0, Math.min(1, (g.way === 1 ? -dx : dx) / (g.w * (single ? 0.9 : 1.6)))));
  };
  const up = (e: React.PointerEvent) => {
    const g = grip.current; grip.current = null; if (!g) return;
    if (!g.moved) { if ((e.target as Element).closest('.rd-page, .rd-cover')) turn(g.way); return; }
    const fast = Math.abs(e.clientX - g.x) / Math.max(1, performance.now() - g.t) > 0.45;
    if (drag !== null && (drag > 0.3 || fast)) turn(g.way);
    setDrag(null);
  };

  const { cloth, ink } = bindingOf(book), way = grip.current?.way ?? 1, first = single ? turned : turned * 2 - 1, many = pages.length;
  const say = !single && turned === 0 ? w.cover : single ? w.page(turned + 1, many) : w.pages(Math.max(1, first), Math.min(many, first + 1), many);
  const render = (p: Page | null, side: 'l' | 'r') => (p ? <Paper page={p} book={book} side={side} held={design === 'leather'} /> : null);

  return (
    <div ref={box} className="ln rd" data-design={design} role="dialog" aria-modal="true" aria-label={named(book.name)} tabIndex={-1} data-no-translate="" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="rd-book" data-single={single || undefined} data-shut={(!single && turned === 0 && drag === null) || undefined} style={{ '--cloth': cloth, '--ink': ink } as CSSProperties} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { grip.current = null; setDrag(null); }}>
        <i className="rd-board" /><i className="rd-board rd-board-r" /><i className="rd-edge" /><i className="rd-edge rd-edge-r" />
        {leaves.map(([front, back], i) => {
          if (Math.abs(i - turned + 0.5) > 2.6) return null;
          const over = i < turned, moving = drag !== null && (way === 1 ? i === turned : i === turned - 1), at = moving ? (way === 1 ? drag! : 1 - drag!) : over ? 1 : 0;
          return (
            <div key={i} className="rd-leaf" data-moving={moving || undefined} data-over={over || undefined} style={{ '--at': at, zIndex: moving ? 50 : over ? 10 + i : 30 - i } as CSSProperties} aria-hidden={!(single ? i === turned : i === turned || i === turned - 1)}>
              <div className="rd-side rd-front">{single ? render(front, 'r') : i === 0 ? <div className="rd-cover">{design === 'own' ? <Cover book={book} flat /> : <Front design={design} book={book} line={line} />}</div> : render(front, 'r')}<i className="rd-shade" /></div>
              <div className="rd-side rd-behind">{render(back, 'l')}<i className="rd-shade" /></div>
            </div>
          );
        })}
      </div>
      <div className="rd-bar">
        <button type="button" onClick={() => turn(-1)} disabled={turned <= 0} aria-label={w.before}><Sign name="left" size={22} /></button>
        <p role="status">{say}</p>
        <button type="button" onClick={() => turn(1)} disabled={turned >= last} aria-label={w.after}><Sign name="right" size={22} /></button>
      </div>
      <button type="button" className="rd-x" onClick={onClose} aria-label={w.close}><Sign name="cross" size={22} /></button>
    </div>
  );
}

function Paper({ page, book, side, held }: { page: Page; book: Pb; side: 'l' | 'r'; /** Held by corners, not printed on the page. */ held: boolean }): ReactNode {
  const w = useBookWords();
  if (page.kind === 'title') return <div className="rd-page rd-words" data-side={side}><p className="rd-name" style={{ '--len': Math.max(9, book.name.length) } as CSSProperties}>{named(book.name)}</p>{book.description && <p>{book.description}</p>}<small>{book.toName ? w.by(named(book.toName)) : ''}</small></div>;
  if (page.kind === 'end') return <div className="rd-page rd-words" data-side={side}><p className="rd-name" style={{ '--len': 12 } as CSSProperties}>{w.end}</p><small>{w.count(book.photos.length)}</small></div>;
  if (page.kind === 'blank') return <div className="rd-page" data-side={side} />;
  return <div className="rd-page" data-side={side} data-kind={page.kind}>{page.photos.map((p) => <Shot key={p.id} photo={p} held={held} />)}</div>;
}
function Shot({ photo, held }: { photo: PbPhoto; held: boolean }) {
  const w = useBookWords(), src = photo.url ?? photo.thumb, small = (e: SyntheticEvent<HTMLImageElement>) => { if (photo.thumb && e.currentTarget.src !== photo.thumb) e.currentTarget.src = photo.thumb; };
  if (held && src) return <figure><Print design="leather" src={src} alt={photo.caption ?? ''} eager onError={small} />{photo.caption && <figcaption>{photo.caption}</figcaption>}</figure>;
  // eslint-disable-next-line @next/next/no-img-element
  return <figure>{src ? <img src={src} alt={photo.caption ?? ''} draggable={false} onError={small} /> : <span className="rd-locked"><Sign name="lock" size={26} />{w.locked}</span>}{photo.caption && <figcaption>{photo.caption}</figcaption>}</figure>;
}
