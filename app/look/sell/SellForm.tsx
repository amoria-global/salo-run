'use client';
/**
 * Making or changing an album that is sold by the piece. A new one is made with all its photos in one go and then, if wanted, sent to be looked
 * at; if only the sending fails the album is kept and nothing is uploaded twice. When an album is changed, each photo leaves the waiting list as
 * soon as it has arrived, so saving again goes on where it stopped.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { guardImageInput, screenFiles } from '@/app/lib/imageQuality';
import { priceError, usePaymentLimit } from '@/lib/paymentLimits';
import Dialog from '../Dialog';
import { Sure } from '../kit';
import { Pen, Sign } from '../parts';
import { call, sendAlbum, type Kind, type Money, type SellAlbum } from './api';
import { useSellWords } from './words';

function useSeen(files: File[]) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}
const pictures = (files: FileList | File[] | null) => Array.from(files ?? []).filter((f) => f.type.startsWith('image/'));
const idOf = (m: Money) => m.id || m.code;

export default function SellForm({ album, kinds, currencies, defaultCurrencyId, onChanged, onClose }: { album: SellAlbum | null; kinds: Kind[]; currencies: Money[]; defaultCurrencyId?: string; onChanged: () => void; onClose: (say?: string) => void }) {
  const w = useSellWords(), { t } = useLanguage(), id = useId(), was = currencies.find((m) => m.code === album?.currencyAbbreviation);
  const [title, setTitle] = useState(album?.title ?? ''), [about, setAbout] = useState(album?.description ?? ''), [kind, setKind] = useState(''), [price, setPrice] = useState(album?.pricePerImage != null ? String(album.pricePerImage) : ''), [money, setMoney] = useState(album ? (was ? idOf(was) : '') : defaultCurrencyId ?? '');
  const [cover, setCover] = useState<File[]>([]), [files, setFiles] = useState<File[]>([]), [old, setOld] = useState(album?.images ?? []), [out, setOut] = useState<string | null>(null), [over, setOver] = useState(false);
  const [busy, setBusy] = useState<'' | 'save' | 'send'>(''), [error, setError] = useState(''), [kept, setKept] = useState<string | null>(null);
  const coverSeen = useSeen(cover)[0] ?? album?.coverImage, seen = useSeen(files), limit = usePaymentLimit(currencies.find((m) => idOf(m) === money)?.code), priceBad = priceError(price, limit), pickCover = useRef<HTMLInputElement>(null), pickFiles = useRef<HTMLInputElement>(null);
  const missing = !title.trim() ? w.need.title : !album && !kind ? w.need.kind : !price ? w.need.price : priceBad ? t(priceBad) : !money ? w.need.money : !old.length && !files.length ? w.need.photos : '';
  const add = (list: File[]) => { setFiles((f) => [...f, ...list]); setError(''); };
  const why = (e: unknown) => t((e as Error).message) || w.notSaved;

  const send = async (made: string) => {
    setBusy('send');
    try { await sendAlbum(made); onChanged(); onClose(w.sent); } catch (e) { setKept(made); setError(`${w.keptNot} ${t((e as Error).message)}`.trim()); onChanged(); } finally { setBusy(''); }
  };
  const change = async (body: FormData) => {
    let left = files;
    try {
      await call(`albums/${album!.id}`, { method: 'PUT', body });
      while (left.length) { const one = new FormData(); one.append('file', left[0]); await call(`albums/${album!.id}/images`, { method: 'POST', body: one }); left = left.slice(1); setFiles(left); }
      onChanged(); onClose(w.saved);
    } catch (e) { setError([why(e), left.length ? w.half(left.length) : ''].filter(Boolean).join(' ')); onChanged(); } finally { setBusy(''); }
  };
  const save = async (then: 'send' | 'keep') => {
    if (missing) return setError(missing);
    setError(''); setBusy('save');
    const body = new FormData();
    body.append('title', title.trim()); if (about) body.append('description', about); body.append('pricePerImage', price); body.append('currencyId', money); if (cover[0]) body.append('coverImage', cover[0]);
    if (album) return change(body);
    body.append('category', kind); files.forEach((f) => body.append('images', f));
    try {
      const made = String(((await call('albums/content', { method: 'POST', body })).data as { id?: string } | null)?.id ?? '');
      if (then === 'send' && made) return void send(made);
      setBusy(''); onChanged(); onClose(w.kept);
    } catch (e) { setError(why(e)); setBusy(''); }
  };
  const takeOut = async () => {
    setBusy('save');
    try { await call(`albums/${album!.id}/images/${out}`, { method: 'DELETE' }); setOld((o) => o.filter((x) => x.id !== out)); onChanged(); } catch (e) { setError(why(e)); } finally { setOut(null); setBusy(''); }
  };
  const few = [...old.map((o) => ({ url: o.fileUrl, out: () => setOut(o.id) })), ...seen.map((url, i) => ({ url, out: () => setFiles((f) => f.filter((_, k) => k !== i)) }))];

  return (
    <>
      <Dialog labelledBy={id} wide busy={!!busy} onClose={() => onClose()} closeLabel={w.close}><h2 id={id}><Pen text={album ? w.editTitle : w.newTitle} brand={false} /></h2>
        {kept ? <><p className="wrong" role="alert">{error}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={!!busy} onClick={() => onClose(w.kept)}>{w.keep}</button><button type="button" className="ln-btn ln-btn-pink" disabled={!!busy} onClick={() => { setError(''); void send(kept); }}>{busy ? w.sending : w.send}</button></div></> : (
          <form className="kt-form" onSubmit={(e) => { e.preventDefault(); void save('send'); }}>
            {album?.contentApprovalStatus === 'REJECTED' && album.contentApprovalComment ? <blockquote className="sell-back"><b>{w.why}</b>{album.contentApprovalComment}</blockquote> : !album && <p>{w.newLine}</p>}
            <label className="fld">{w.name}<input value={title} maxLength={160} placeholder={w.nameHint} onChange={(e) => setTitle(e.target.value)} /></label>
            <label className="fld">{w.about}<textarea rows={2} value={about} onChange={(e) => setAbout(e.target.value)} /></label>
            {!album && <label className="fld">{w.kind}<select value={kind} onChange={(e) => setKind(e.target.value)}><option value="" />{kinds.map((k) => <option key={k.name} value={k.name}>{t(k.label)}</option>)}</select></label>}
            <div className="kt-two">
              <label className="fld">{w.price}<input inputMode="decimal" value={price} aria-invalid={!!priceBad} onChange={(e) => setPrice(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))} /></label>
              <label className="fld">{w.money}<select value={money} onChange={(e) => setMoney(e.target.value)}><option value="" />{currencies.map((m) => <option key={idOf(m)} value={idOf(m)}>{m.code}</option>)}</select></label>
            </div>
            {priceBad && <p className="wrong">{t(priceBad)}</p>}
            <h3>{w.cover}</h3>
            <div className="sell-cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {coverSeen ? <img src={coverSeen} alt="" /> : <span />}
              <div><button type="button" className="ln-btn ln-btn-line" onClick={() => pickCover.current?.click()}>{coverSeen ? w.other : w.pick}</button><p>{w.coverLine}</p></div>
              <input ref={pickCover} type="file" hidden accept="image/*" aria-label={w.cover} onChange={guardImageInput((e) => setCover(pictures(e.target.files).slice(0, 1)), 'delivery')} />
            </div>
            <h3>{w.photosTitle}</h3>
            <div className="sell-drop" data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void screenFiles(pictures(e.dataTransfer.files), 'delivery').then(add); }}>
              <button type="button" className="ln-btn ln-btn-line" onClick={() => pickFiles.current?.click()}><Sign name="plus" size={18} />{w.add}</button><span>{w.drop}</span>
              <input ref={pickFiles} type="file" hidden multiple accept="image/*" aria-label={w.add} onChange={guardImageInput((e) => { add(pictures(e.target.files)); if (pickFiles.current) pickFiles.current.value = ''; }, 'delivery')} />
            </div>
            {few.length > 0 && <ul className="sell-few">{few.map((p, i) => (
              <li key={p.url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="" loading="lazy" /><button type="button" disabled={!!busy} onClick={p.out} aria-label={w.out(i + 1)}><Sign name="cross" size={16} /></button>
              </li>
            ))}</ul>}
            {error && <p className="wrong" role="alert">{error}</p>}
            <div className="dg-acts">{album ? <button type="button" className="ln-btn ln-btn-pink" disabled={!!busy} onClick={() => void save('keep')}>{busy ? w.saving : w.save}</button> : (
              <><button type="button" className="ln-btn ln-btn-line" disabled={!!busy} onClick={() => void save('keep')}>{w.keep}</button><button type="submit" className="ln-btn ln-btn-pink" disabled={!!busy}>{busy === 'send' ? w.sending : busy ? w.saving : w.send}</button></>
            )}</div>
          </form>
        )}
      </Dialog>
      {out && <Sure title={w.takeOut} line={w.takeOutLine} yes={w.remove} bad busy={!!busy} onNo={() => setOut(null)} onYes={() => void takeOut()} />}
    </>
  );
}
