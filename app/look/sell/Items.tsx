'use client';
/** The photos and clips inside an album that is sold by the piece: how each stands, its own price, the words to find it by. Steered by ExploreStudio. */
import { useId, useRef, useState } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { guardImageInput, screenFiles } from '@/app/lib/imageQuality';
import type { Item, Upload } from '@/app/pages/photographer/ExploreStudio';
import { clockOf } from '@/lib/explore';
import Dialog from '../Dialog';
import { Pen, Shape, Sign, priced } from '../parts';
import { useSellWords } from './words';
import './sell.css';

type Draft = { title: string; price: string; tags: string };
type Props = {
  currency: string; items: Item[]; loading: boolean; error: string; uploads: Upload[]; savingId: string | null;
  draftOf: (i: Item) => Draft; edit: (i: Item, d: Partial<Draft>) => void; save: (i: Item, publish?: boolean) => Promise<void>; addFiles: (f: FileList | File[] | null) => Promise<void>; onClose: () => void;
};
export default function Items({ currency, items, loading, error, uploads, savingId, draftOf, edit, save, addFiles, onClose }: Props) {
  const w = useSellWords(), { t, language } = useLanguage(), id = useId(), pick = useRef<HTMLInputElement>(null), [over, setOver] = useState(false), busy = uploads.some((u) => u.state === 'uploading');
  return (
    <Dialog labelledBy={id} wide busy={busy} onClose={onClose} closeLabel={w.close}><h2 id={id}><Pen text={w.itemsTitle} brand={false} /></h2><p>{w.itemsLine(currency)}</p>
      <div className="sell-drop" data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void screenFiles(e.dataTransfer.files, 'delivery').then(addFiles); }}>
        <button type="button" className="ln-btn ln-btn-pink" onClick={() => pick.current?.click()}><Sign name="plus" size={18} />{w.choose}</button><span>{w.drop}</span>
        <input ref={pick} type="file" multiple hidden aria-label={w.choose} accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,.mp4,.mov" onChange={guardImageInput((e) => { void addFiles(e.target.files); e.target.value = ''; }, 'delivery')} />
      </div>
      {uploads.length > 0 && <ul className="sell-ups" aria-live="polite">{uploads.slice(-8).map((u) => <li key={u.key} data-bad={u.state === 'error' || undefined}><span>{u.name}</span>{u.state === 'uploading' ? `${w.up} ${u.kind === 'clip' ? `${u.pct} %` : ''}` : u.state === 'done' ? w.upDone : t(u.message ?? '') || w.item.FAILED}</li>)}</ul>}
      {error && <p className="wrong" role="alert">{t(error) || w.itemsBad}</p>}
      {loading ? <Shape h={180} /> : !items.length && !error ? <p>{w.empty}</p> : (
        <ul className="sell-items">{items.map((it) => {
          const d = draftOf(it), on = it.status === 'LIVE', off = it.status === 'UNPUBLISHED', bad = it.status === 'FAILED' || it.status === 'REJECTED';
          return (
            <li key={it.id}>
              <div className="sell-head">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {it.thumbnailUrl ? <img src={it.thumbnailUrl} alt="" loading="lazy" /> : <span><Sign name={it.mediaType === 'VIDEO' ? 'play' : 'photo'} size={24} /></span>}
                <div><p className="sell-state" data-s={bad ? 'REJECTED' : it.status}>{w.item[it.status]}</p><p>{[it.mediaType === 'VIDEO' ? w.clip : w.photo, clockOf(it.durationSeconds), w.sold(it.sales)].filter(Boolean).join(', ')}</p></div>
              </div>
              {it.message && !on && <p className={bad ? 'wrong' : ''}>{t(it.message)}</p>}
              <label className="fld">{w.name}<input value={d.title} maxLength={160} onChange={(e) => edit(it, { title: e.target.value })} /></label>
              <label className="fld">{w.itemPrice(it.albumPrice != null ? priced(it.albumPrice, currency, language) : '')}<input inputMode="decimal" value={d.price} onChange={(e) => edit(it, { price: e.target.value.replace(',', '.').replace(/[^\d.]/g, '') })} /></label>
              <label className="fld">{w.tags}<input value={d.tags} placeholder={w.tagsHint} onChange={(e) => edit(it, { tags: e.target.value })} /></label>
              <div className="ln-acts"><button type="button" className="ln-btn ln-btn-navy" disabled={savingId === it.id} onClick={() => void save(it)}>{savingId === it.id ? w.sending : w.save}</button>{(on || off) && <button type="button" className="ln-text" disabled={savingId === it.id} onClick={() => void save(it, off)}>{on ? w.hide : w.show}</button>}</div>
            </li>
          );
        })}</ul>
      )}
    </Dialog>
  );
}
