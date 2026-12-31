'use client';
/** The photo on the front of a book: the chosen cover, and when that cannot be shown the first photos of the book, one after the other. */
import { useState } from 'react';
import type { Pb } from '@/lib/photobooks';
import { showOriginal, smallOf } from '@/lib/smallPhoto';

type Shown = { src?: string; onLost: () => void };
/** {@code src} is undefined where no photo can be shown, so a cover can be drawn without the space for one. */
export function useCover(book: Pb): Shown {
  const [lost, setLost] = useState<string[]>([]), all = [book.coverImage, ...book.photos.slice(0, 3).map((p) => p.url ?? p.thumb)], src = all.find((x): x is string => !!x && !lost.includes(x));
  return { src, onLost: () => { if (src) setLost((was) => [...was, src]); } };
}

export function CoverPhoto({ src, onLost, lazy }: Shown & { lazy?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img key={src} src={smallOf(src)} alt="" loading={lazy ? 'lazy' : undefined} draggable={false} onError={(e) => { if (!showOriginal(e.currentTarget, src)) onLost(); }} /> : null;
}
