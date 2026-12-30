'use client';
/** Albums sold by the piece: each one a print with its price on a tag. Nothing goes on sale before somebody looked at it. */
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { showOriginal, smallOf } from '@/lib/smallPhoto';
import { useLanguage } from '@/app/context/LanguageContext';
import { usePermissions } from '@/app/lib/usePermissions';
import { useAsk } from '../ask';
import { Choice, Dots, Find, Nothing, Pick, Sure } from '../kit';
import { Missing, Shape, named, priced } from '../parts';
import { call, listSell, sendAlbum, type Money, type SellAlbum } from './api';
import SellForm from './SellForm';
import { useSellWords } from './words';
import './sell.css';

const Items = dynamic(() => import('@/app/pages/photographer/ExploreStudio'), { ssr: false });
type State = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'LIVE' | 'REJECTED';
export const stateOf = (a: Pick<SellAlbum, 'contentApprovalStatus' | 'isPublished'>): State => (a.contentApprovalStatus === 'APPROVED' && a.isPublished ? 'LIVE' : a.contentApprovalStatus ?? 'DRAFT');
const ORDER: State[] = ['REJECTED', 'DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'LIVE'];

export default function Sell({ currencies, defaultCurrencyId, openSignal }: { currencies: Money[]; defaultCurrencyId?: string; /** Counts up when "Sell moments" asks for a new album. */ openSignal: number }) {
  const w = useSellWords(), { t, language } = useLanguage(), { hasPermission } = usePermissions(), [got, again] = useAsk('sell-albums', listSell);
  const [find, setFind] = useState(''), [state, setState] = useState<'all' | State>('all'), [kind, setKind] = useState('');
  const [form, setForm] = useState<SellAlbum | 'new' | null>(null), [inside, setInside] = useState<SellAlbum | null>(null), [ask, setAsk] = useState<{ what: 'send' | 'delete'; a: SellAlbum } | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [said, setSaid] = useState('');
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (openSignal > 0) setForm('new'); }, [openSignal]);

  if (got.state === 'missing') return <Missing say={w.loadBad} again={w.again} onAgain={again} />;
  if (got.state === 'loading') return <div className="sell" aria-busy="true">{[0, 1, 2].map((i) => <Shape key={i} h={300} />)}</div>;
  const { albums, kinds: allKinds } = got.data, make = hasPermission('albums.create'), q = find.trim().toLowerCase();
  const kinds = [...new Map(albums.filter((a) => a.contentCategory).map((a) => [a.contentCategory!, t(a.contentCategoryLabel || a.contentCategory!)])).entries()];
  const shown = albums.filter((a) => (state === 'all' || stateOf(a) === state) && (!kind || a.contentCategory === kind) && (!q || a.title.toLowerCase().includes(q)));
  const copy = async (a: SellAlbum) => { try { await navigator.clipboard.writeText(`https://connekyt.com/user/browse-photos/${a.shareSlug}`); setSaid(w.copied); } catch { setSaid(w.copyBad); } };
  const yes = async () => {
    if (!ask) return;
    setBusy(true); setError('');
    try {
      await (ask.what === 'send' ? sendAlbum(ask.a.id) : call(`albums/${ask.a.id}`, { method: 'DELETE' }));
      setSaid(ask.what === 'send' ? w.sent : w.deleted); setAsk(null); again();
    } catch (e) { setError(t((e as Error).message) || w.notSaved); } finally { setBusy(false); }
  };
  const maker = make && <button type="button" className="ln-btn ln-btn-pink" onClick={() => setForm('new')}>{w.make}</button>;
  return (
    <>
      <p role="status" className="sell-said">{said}</p>
      {!albums.length ? <Nothing title={w.none} line={make ? w.noneLine : w.noneNot}>{maker}</Nothing> : (
        <>
          <div className="sell-top"><p>{w.line}</p>{maker}</div>
          <div className="kt-tools"><Choice<'all' | State> value={state} onChange={setState} options={[['all', w.all, albums.length], ...ORDER.map((s): [State, string, number] => [s, w.state[s], albums.filter((a) => stateOf(a) === s).length]).filter((o) => o[2])]} />
            <div><Find value={find} onChange={setFind} label={w.find} />{kinds.length > 1 && <Pick value={kind} onChange={setKind} label={w.kind} options={[['', w.kinds], ...kinds]} />}</div></div>
          {!shown.length ? <Nothing title={w.noMatch}><button type="button" className="ln-btn ln-btn-line" onClick={() => { setFind(''); setState('all'); setKind(''); }}>{w.clear}</button></Nothing> : (
            <ul className="sell">{shown.map((a) => {
              const s = stateOf(a), name = named(a.title), mine = s === 'DRAFT' || s === 'REJECTED', none = !(a.imageCount ?? 0), cover = a.coverImage || a.images?.[0]?.fileUrl;
              return (
                <li key={a.id}>
                  <div className="sell-pic">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {cover && <img src={smallOf(cover)} alt="" loading="lazy" onError={(e) => { if (!showOriginal(e.currentTarget, cover)) e.currentTarget.hidden = true; }} />}
                    {a.pricePerImage != null && <span className="tag"><b>{priced(a.pricePerImage, a.currencyAbbreviation ?? 'USD', language)}</b><small>{w.each}</small></span>}
                  </div>
                  <div className="sell-line"><div><h3>{name}</h3><p>{[a.contentCategoryLabel && t(a.contentCategoryLabel), w.photos(a.imageCount ?? 0)].filter(Boolean).join(', ')}</p></div>
                    <Dots label={w.more(name)} deeds={[make && mine && { word: w.edit, go: () => setForm(a) }, !!a.shareSlug && { word: w.link, go: () => void copy(a) }, hasPermission('albums.delete') && { word: w.remove, bad: true, go: () => setAsk({ what: 'delete', a }) }]} /></div>
                  <p className="sell-state" data-s={s}>{w.state[s]}</p>
                  {s === 'REJECTED' && a.contentApprovalComment && <blockquote><b>{w.why}</b>{a.contentApprovalComment}</blockquote>}
                  <div className="ln-acts">
                    {mine && hasPermission('albums.publish') && <button type="button" className="ln-btn ln-btn-pink" disabled={none} onClick={() => setAsk({ what: 'send', a })}>{w.send}</button>}
                    {make && <button type="button" className="ln-btn ln-btn-line" onClick={() => setInside(a)}>{w.items}</button>}
                  </div>
                  {mine && none && <p className="sell-none">{w.noPhotos}</p>}
                </li>
              );
            })}</ul>
          )}
        </>
      )}
      {form && <SellForm album={form === 'new' ? null : form} kinds={allKinds} currencies={currencies} defaultCurrencyId={defaultCurrencyId} onChanged={again} onClose={(say) => { setForm(null); if (say) setSaid(say); }} />}
      {inside && <Items albumId={inside.id} albumTitle={named(inside.title)} currency={inside.currencyAbbreviation || 'USD'} onClose={() => { setInside(null); again(); }} />}
      {ask && <Sure title={ask.what === 'send' ? w.sendTitle : w.delTitle} line={(ask.what === 'send' ? w.sendLine : w.delLine)(named(ask.a.title))} yes={ask.what === 'send' ? w.send : w.remove} bad={ask.what === 'delete'} busy={busy} error={error} onNo={() => { setAsk(null); setError(''); }} onYes={() => void yes()} />}
    </>
  );
}
