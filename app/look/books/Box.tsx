'use client';
/**
 * The wooden box a photobook lives in. Real sides, a floor of velvet, a lid on a hinge at the back. It is made of ordinary boxes turned in
 * space by the style sheet, with photographs of real wood, cloth and velvet on them, so it costs a phone no more than a few pictures.
 */
import type { CSSProperties, ReactNode } from 'react';
import { showOriginal, smallOf } from '@/lib/smallPhoto';
import type { Pb } from '@/lib/photobooks';
import { named } from '../parts';
import { bindingOf } from './pages';
import './box.css';

/** The front of the book: cloth, one photo let into it, the name in foil. */
export function Cover({ book, flat = false }: { book: Pb; flat?: boolean }) {
  const { cloth, ink } = bindingOf(book), picture = book.coverImage ?? book.photos[0]?.thumb ?? book.photos[0]?.url, name = named(book.name);
  return (
    <span className="cv" data-flat={flat || undefined} style={{ '--cloth': cloth, '--ink': ink, '--len': Math.max(10, name.length) } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="cv-pic">{picture && <img src={smallOf(picture)} alt="" draggable={false} onError={(e) => { showOriginal(e.currentTarget, picture); }} />}</span><b>{name}</b>
    </span>
  );
}

export default function Box({ book, open, tied, onLid, onBook, note, lidWords, bookWords, children }: { book: Pb; open: boolean; /** Held shut by a ribbon until something is settled. */ tied?: string; onLid: () => void; onBook: () => void; /** What is written inside the lid. */ note: ReactNode; lidWords: string; bookWords: string; children?: ReactNode }) {
  const name = named(book.name);
  return (
    <div className="bx" data-open={open || undefined} data-tied={tied ? '' : undefined}>
      <div className="bx-turn">
        <i className="bx-shadow" />
        <i className="bx-floor" /><i className="bx-in bx-back" /><i className="bx-in bx-left" /><i className="bx-in bx-right" />
        <button type="button" className="bx-book" onClick={onBook} tabIndex={open ? 0 : -1} aria-hidden={!open} aria-label={bookWords}><i className="bx-pages" /><Cover book={book} /></button>
        <i className="bx-rim" /><span className="bx-front"><i className="bx-lock" /></span>
        <div className="bx-lid">
          <span className="bx-inside"><span>{note}</span></span>
          <button type="button" className="bx-top" onClick={onLid} aria-expanded={open} aria-label={lidWords}><b style={{ '--len': Math.max(9, name.length) } as CSSProperties}>{name}</b></button>
          <i className="bx-edge" />
        </div>
        {tied && <><i className="bx-ribbon" /><i className="bx-ribbon bx-across" /><span className="bx-tag">{tied}</span></>}
      </div>
      {children}
    </div>
  );
}

/** The same box, shut and small, as something lying on a table. */
export const ClosedBox = ({ book }: { book: Pb }) => {
  const name = named(book.name);
  return <span className="bxs"><b style={{ '--len': Math.max(9, name.length) } as CSSProperties}>{name}</b><i /></span>;
};
