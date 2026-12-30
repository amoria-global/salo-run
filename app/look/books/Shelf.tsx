'use client';
/**
 * Books upright on real wood, the names on their spines; when there is room, some turn their cover to the front, as on a shelf at home. A
 * ribbon hangs out of one that waits for its owner. Those still being made are not bound yet: they lie as prints on the cutting mat.
 */
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { pbCopy, photoCountLabel, type CopyKey } from '@/lib/photobookCopy';
import { statusInfo, type Pb, type Shelf as Side } from '@/lib/photobooks';
import { isDesign } from '../designs/designs';
import { Front } from '../designs/Volume';
import { named } from '../parts';
import type { Role } from '../rooms';
import { Cover } from './Box';
import { bindingOf, bodyOf } from './pages';
import './shelf.css';

export const bookHref = (role: Role, id: string, received: boolean) => (role === 'photographer' ? `/user/photographer/photobooks/${id}${received ? '?received=1' : ''}` : `/user/${role}/gallery/photobooks/${id}`);
type Props = { books: Pb[]; role: Role; side?: Side };
function useStanding(side: Side) {
  const { language } = useLanguage();
  return (b: Pb) => { const info = statusInfo(b, side); return { info, state: info.raw ?? pbCopy(language, info.key as CopyKey), many: photoCountLabel(language, b.mediaCount) }; };
}

/** How many show their front: all of a few, one of many. The others stand as spines, which is how a shelf holds a lot. */
export const facing = (n: number) => (n <= 4 ? n : n <= 9 ? 3 : 1);

export default function Shelf({ books, role, side = 'mine' }: Props) {
  const of = useStanding(side), front = facing(books.length);
  return (
    <ul className="shelf">
      {books.map((b, i) => {
        const { cloth, ink, tall, thick } = bindingOf(b), { info, state, many } = of(b), name = named(b.name), raw = bodyOf(b) === 'bench', look = isDesign(b.layout) ? b.layout : 'own';
        return (
          <li key={b.id} data-face={i < front ? (i === 0 ? 'always' : 'wide') : undefined}>
            <Link href={bookHref(role, b.id, side === 'received')} className="spine" data-raw={raw || undefined} data-needs={info.bucket === 'needs' || undefined} aria-label={`${name}. ${state}. ${many}`}
              style={{ '--cloth': cloth, '--ink': ink, '--tall': `${tall}px`, '--thick': `${thick}px`, '--len': Math.max(12, name.length) } as CSSProperties}>
              {i < front && <span className="spine-face">{look === 'own' ? <Cover book={b} /> : <Front design={look} book={b} />}</span>}<b>{name}</b><i className="spine-top" /><span className="spine-say"><strong>{name}</strong>{state}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The workbench: loose prints, a strip of paper with the name, and where the book is right now. */
export function Bench({ books, role, side = 'mine' }: Props) {
  const of = useStanding(side);
  return (
    <ul className="bench">
      {books.map((b) => {
        const { info, state, many } = of(b), pics = b.photos.slice(0, 3).map((p) => p.thumb ?? p.url);
        return (
          <li key={b.id}><Link href={bookHref(role, b.id, side === 'received')} data-needs={info.bucket === 'needs' || undefined}>
            <span className="bench-pics" aria-hidden="true">{[2, 1, 0].map((i) => {
              // eslint-disable-next-line @next/next/no-img-element
              return <i key={i} style={{ '--i': i } as CSSProperties}>{pics[i] && <img src={pics[i]} alt="" loading="lazy" />}</i>;
            })}</span>
            <span className="bench-name"><b>{named(b.name)}</b><small>{state}{many ? `, ${many}` : ''}</small></span>
          </Link></li>
        );
      })}
    </ul>
  );
}
