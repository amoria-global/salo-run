'use client';
/** A closed book on the table: an album in leather with its name in gold, or a magazine with a photo to the edges. */
import type { CSSProperties } from 'react';
import { showOriginal, smallOf } from '@/lib/smallPhoto';
import type { Pb } from '@/lib/photobooks';
import { named } from '../parts';
import type { Design } from './designs';
import './designs.css';

export function Front({ design, book, line }: { design: Design; book: Pb; line?: string }) {
  const name = named(book.name), src = book.coverImage ?? book.photos[0]?.url ?? book.photos[0]?.thumb;
  return (
    <span className="fr-cov" data-cover={design} style={{ '--len': Math.max(8, name.length) } as CSSProperties}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {design !== 'leather' && src && <img src={smallOf(src)} alt="" loading="lazy" draggable={false} onError={(e) => { showOriginal(e.currentTarget, src); }} />}
      <b>{name}</b>{line && <small>{line}</small>}
    </span>
  );
}

export default function Volume({ design, book, line, words, onOpen }: { design: Design; book: Pb; line?: string; words: string; onOpen: () => void }) {
  return <button type="button" className="vol" data-vol={design} aria-label={words} onClick={onOpen}><i aria-hidden="true" /><Front design={design} book={book} line={line} /></button>;
}
