/**
 * From a list of photos to the pages of a book. Plain rules, always the same for the same photos in the same order, so the book somebody
 * looked at yesterday is the book they open today. The order is the one they or their photographer chose, and nobody is left out.
 */
import type { Pb, PbPhoto } from '@/lib/photobooks';

export type Page =
  | { kind: 'title' } | { kind: 'end' } | { kind: 'blank' }
  /** full: one photo to the edges. one: one with a margin. pair, trio, four: that many together. */
  | { kind: 'full' | 'one' | 'pair' | 'trio' | 'four'; photos: PbPhoto[] };

const SIZE = { full: 1, one: 1, pair: 2, trio: 3, four: 4 } as const;
type Plan = keyof typeof SIZE;
/** A gallery wall breathes; a grid keeps its photos close together. */
const PLANS: Record<'wall' | 'grid' | 'leather' | 'magazine', Plan[]> = { leather: ['one', 'pair', 'trio', 'one', 'four'], magazine: ['full', 'full', 'pair', 'one', 'full', 'trio'], wall: ['full', 'one', 'pair', 'full', 'trio', 'one'], grid: ['full', 'four', 'pair', 'full', 'four', 'trio'] };

export function pagesOf(book: Pick<Pb, 'photos' | 'layout'>): Page[] {
  const plan = PLANS[book.layout === 'gallery-wall' ? 'wall' : book.layout === 'leather' || book.layout === 'magazine' ? book.layout : 'grid'], photos = book.photos, out: Page[] = [{ kind: 'title' }];
  for (let i = 0, at = 0; at < photos.length; i++) {
    const left = photos.length - at, want = plan[i % plan.length], kind = SIZE[want] <= left ? want : (['full', 'pair', 'trio'] as const)[left - 1];
    out.push({ kind, photos: photos.slice(at, at + SIZE[kind]) });
    at += SIZE[kind];
  }
  // The last page is always the back of a leaf, so the book closes on paper and not on air.
  if (out.length % 2 === 0) out.push({ kind: 'blank' });
  out.push({ kind: 'end' });
  return out;
}

const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
/** Cloth, thread and the ink on the spine. A book keeps its colour for life. */
export const CLOTHS: [cloth: string, ink: string][] = [['#1f3d6b', '#f3dca4'], ['#7a1f3d', '#f7d9c0'], ['#2f5446', '#eadfb8'], ['#b4552d', '#fff0dc'], ['#3a3350', '#e6c9f0'], ['#c9a25a', '#3a2408'], ['#8c2f6b', '#ffe3f2'], ['#27606b', '#e2f4ee']];
export function bindingOf(b: Pick<Pb, 'id' | 'name' | 'mediaCount'>): { cloth: string; ink: string; tall: number; thick: number } {
  const h = hash(b.id + b.name), [cloth, ink] = CLOTHS[h % CLOTHS.length];
  return { cloth, ink, tall: 196 + ((h >> 3) % 5) * 9, thick: Math.round(Math.min(66, 40 + Math.sqrt(b.mediaCount) * 3)) };
}

/** How a book stands with somebody: bound and boxed, tied up until something is paid, or still loose on the workbench. */
export type Body = 'box' | 'tied' | 'bench';
export const bodyOf = (b: Pick<Pb, 'status'>): Body => { const s = (b.status ?? '').toUpperCase(); return s === 'COMPLETED' || s === 'RESUBMITTED' ? 'box' : s === 'PENDING_PAYMENT' ? 'tied' : 'bench'; };
