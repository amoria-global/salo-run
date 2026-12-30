'use client';
/**
 * What somebody kept and bought on Explore. Everything seen here is a preview with a mark on it; an original only comes through the links of an
 * opened purchase, and those run out (lib/explore.ts).
 */
import { useId, useState } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { getLandingUrl } from '@/lib/api';
import { clockOf, listPurchases, listSaved, unlock, unsave, type PurchaseRow, type SavedItem, type Unlocked } from '@/lib/explore';
import { useAsk } from '../ask';
import Dialog from '../Dialog';
import { Nothing, Top } from '../kit';
import { Missing, Pen, Shape, Sign, named } from '../parts';
import { useKeptWords } from './words';
import './kept.css';

const exploreUrl = () => `${(getLandingUrl() || 'https://connekyt.com').replace(/\/$/, '')}/explore`;
/** In the money it was sold in, with its three letters, so a price is never taken for another money. */
export const priced = (n: number | null, code: string | null, lang: string) => (n == null || !code ? '' : `${code} ${new Intl.NumberFormat(lang, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n)}`);

export default function Kept({ view }: { view: 'saved' | 'purchases' }) {
  const w = useKeptWords();
  return (
    <main className="ln kt kp" data-no-translate=""><div className="ln-in">
      <Top title={view === 'saved' ? w.saved : w.bought} line={view === 'saved' ? w.savedLine : w.boughtLine}><a className="ln-btn ln-btn-line" href={exploreUrl()}>{w.explore}</a></Top>
      {view === 'saved' ? <Saved /> : <Bought />}
    </div></main>
  );
}

function Saved() {
  const w = useKeptWords(), { language } = useLanguage(), [got, again] = useAsk<SavedItem[]>('explore-saved', () => listSaved()), [gone, setGone] = useState<string[]>([]), [busy, setBusy] = useState(''), [said, setSaid] = useState('');
  if (got.state === 'loading') return <div className="kp-wall" aria-busy="true">{[260, 190, 320, 230, 280, 200].map((h, i) => <Shape key={i} h={h} />)}</div>;
  if (got.state === 'missing') return <Missing say={w.loadBad} again={w.again} onAgain={again} />;
  const items = got.data.filter((i) => !gone.includes(i.id));
  const drop = async (id: string) => { setBusy(id); setSaid(''); try { await unsave(id); setGone((g) => [...g, id]); setSaid(w.dropped); } catch { setSaid(w.notDropped); } finally { setBusy(''); } };
  return (
    <>
      <p role="status" className="kp-said">{said}</p>
      {!items.length ? <Nothing title={w.noneSaved} line={w.noneSavedLine}><a className="ln-btn ln-btn-pink" href={exploreUrl()}>{w.explore}</a></Nothing> : (
        <ul className="kp-wall">{items.map((i) => {
          const name = named(i.title) || (i.mediaType === 'VIDEO' ? w.clip : w.photo);
          return (
            <li key={i.id}>
              <a href={`${exploreUrl()}?item=${encodeURIComponent(i.id)}`} style={{ aspectRatio: i.aspectRatio }} aria-label={`${name}. ${w.by(named(i.creatorName))}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.thumbnailUrl && <img src={i.thumbnailUrl} alt="" loading="lazy" />}
                {i.mediaType === 'VIDEO' && <i><Sign name="play" size={16} />{clockOf(i.durationSeconds)}</i>}
              </a>
              <div><p><b>{name}</b>{[w.by(named(i.creatorName)), priced(i.priceAmount, i.priceCurrency, language)].filter(Boolean).join(', ')}</p><button type="button" className="kp-heart" disabled={busy === i.id} aria-label={w.drop(name)} onClick={() => void drop(i.id)}><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.800a4.600 4.600 0 0 1 8.500 2.500c0 6.200-8.500 11.200-8.500 11.200z" /></svg></button></div>
            </li>
          );
        })}</ul>
      )}
    </>
  );
}

function Bought() {
  const w = useKeptWords(), { language } = useLanguage(), [got, again] = useAsk<PurchaseRow[]>('explore-bought', () => listPurchases()), [busy, setBusy] = useState(''), [bad, setBad] = useState<{ id: string; say: string } | null>(null), [open, setOpen] = useState<{ row: PurchaseRow; data: Unlocked } | null>(null), id = useId();
  if (got.state === 'loading') return <div className="kp-list" aria-busy="true">{[0, 1, 2].map((i) => <Shape key={i} h={104} />)}</div>;
  if (got.state === 'missing') return <Missing say={w.loadBad} again={w.again} onAgain={again} />;
  if (!got.data.length) return <Nothing title={w.noneBought} line={w.noneBoughtLine}><a className="ln-btn ln-btn-pink" href={exploreUrl()}>{w.explore}</a></Nothing>;
  const look = async (row: PurchaseRow) => {
    setBad(null);
    if (!row.unlockCode) return setBad({ id: row.refid, say: w.noCode });
    setBusy(row.refid);
    try { setOpen({ row, data: await unlock(row.unlockCode) }); } catch (e) { setBad({ id: row.refid, say: (e as { status?: number }).status === 429 ? w.many : w.cannot }); } finally { setBusy(''); }
  };
  return (
    <>
      <ul className="kp-list">{got.data.map((r) => (
        <li key={r.refid}><i aria-hidden="true" /><div><h2>{named(r.title) || w.purchase}</h2><p>{[r.paidAt ? new Date(r.paidAt).toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }) : '', priced(r.amount, r.currency, language)].filter(Boolean).join(', ')}</p>{bad?.id === r.refid && <p className="wrong" role="alert">{bad.say}</p>}</div>
          <button type="button" className="ln-btn ln-btn-pink" disabled={busy === r.refid} aria-label={`${w.open}: ${named(r.title) || w.purchase}`} onClick={() => void look(r)}>{busy === r.refid ? w.opening : w.open}</button></li>
      ))}</ul>
      {open && (
        <Dialog labelledBy={id} wide onClose={() => setOpen(null)} closeLabel={w.close}><h2 id={id}>{open.row.title ? named(open.row.title) : <Pen text={w.files} brand={false} />}</h2><p>{w.links}</p>
          <ul className="kp-files">{open.data.items.map((u) => { const name = named(u.title) || (u.mediaType === 'VIDEO' ? w.clip : w.photo), at = u.viewUrl || u.downloadUrl; return (
            <li key={u.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {u.thumbnailUrl ? <img src={u.thumbnailUrl} alt="" loading="lazy" /> : <span />}<b>{name}</b>{at && <a className="ln-text" href={at} target="_blank" rel="noopener noreferrer" aria-label={`${w.get}: ${name}`}>{w.get}</a>}
            </li>); })}</ul>
          {open.data.zipUrl && <div className="dg-acts"><a className="ln-btn ln-btn-pink" href={open.data.zipUrl} rel="noopener noreferrer">{w.zip}</a></div>}
        </Dialog>
      )}
    </>
  );
}
