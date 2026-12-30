'use client';
/**
 * An album as a pile of prints, never a folder. Told apart without reading: a new one has a pink corner, one in the archive wears a sleeve
 * of wax paper, one that is not paid wears a band.
 */
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { showOriginal, smallOf } from '@/lib/smallPhoto';
import { normalizeImageUrl } from '@/lib/api';
import { Sign } from '../parts';
import './pile.css';

export type PileOf = { id?: string; title?: string; thumbnail?: string | null; coverImage?: string | null; images?: { fileUrl?: string | null; thumbUrl?: string | null }[] | string[] | null };
/** The best picture leads: the cover somebody chose, then the first ones. */
export function shotsOf(a: PileOf, n = 3): string[] {
  const rest = (a.images ?? []).slice(0, n + 2).map((i) => (typeof i === 'string' ? i : i.thumbUrl || i.fileUrl));
  return [a.thumbnail, a.coverImage, ...rest].map((u) => normalizeImageUrl(u)).filter((u, i, all): u is string => !!u && all.indexOf(u) === i).slice(0, n);
}

export default function Pile({ album, href, name, line, fresh, locked, band, children, onPress }: { album: PileOf; href?: string; name: string; line: ReactNode; fresh?: string; locked?: boolean; band?: string; children?: ReactNode; onPress?: () => void }) {
  const pics = shotsOf(album), inside = (
    <>
      <span className="pile-pics" aria-hidden="true">
        {pics.length ? pics.slice().reverse().map((src, i) => {
          // eslint-disable-next-line @next/next/no-img-element
          return <img key={src} src={smallOf(src)} alt="" loading="lazy" onError={(e) => { showOriginal(e.currentTarget, src); }} style={{ '--i': pics.length - 1 - i } as CSSProperties} />;
        }) : <span className="pile-bare"><Sign name="photo" size={34} /></span>}
        {locked && <i className="pile-sleeve"><Sign name="lock" size={22} /></i>}{band && <i className="pile-band">{band}</i>}{fresh && <i className="pile-new">{fresh}</i>}
      </span>
      <b>{name}</b><small>{line}</small>
    </>
  );
  return <div className="pile-in">{href ? <Link href={href} className="pile" data-locked={locked || undefined}>{inside}</Link> : <button type="button" className="pile" data-locked={locked || undefined} onClick={onPress}>{inside}</button>}{children}</div>;
}
