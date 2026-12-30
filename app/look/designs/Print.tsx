'use client';
/** One photo as a thing: in a frame behind glass, held by corners, or with the white border of an instant print. Made in designs.css. */
import type { ReactNode, SyntheticEvent } from 'react';
import type { Design } from './designs';
import './designs.css';

export default function Print({ design, src, alt = '', caption, eager = false, children, onError }: { design: Design; src?: string; alt?: string; caption?: string | null; eager?: boolean; /** Instead of a photo, when there is none to show. */ children?: ReactNode; onError?: (e: SyntheticEvent<HTMLImageElement>) => void }) {
  return (
    <span className="fpr" data-print={design}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} onError={onError} /> : <span className="fpr-none">{children}</span>}
      {design === 'instant' && <em aria-hidden="true">{caption}</em>}
    </span>
  );
}
