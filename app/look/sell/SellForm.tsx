'use client';
/**
 * Making or changing an album that is sold by the piece. A new one is made with all its photos in one go and then, if wanted, sent to be looked
 * at; if only the sending fails the album is kept and nothing is uploaded twice. When an album is changed, each photo leaves the waiting list as
 * soon as it has arrived, so saving again goes on where it stopped.
 */
import { useId, useState } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { priceError, usePaymentLimit } from '@/lib/paymentLimits';
import Dialog from '../Dialog';
import { Sure } from '../kit';
import Making, { Ask, Band, Few, Lay, toWrong, useSeen } from '../make/Making';
import { Cost, Lot, Pile } from '../make/AlbumForm';
import { useMakeWords } from '../make/words';
import { Pen, named, priced } from '../parts';
import { call, sendAlbum, type Kind, type Money, type SellAlbum } from './api';
import { useSellWords } from './words';

const idOf = (m: Money) => m.id || m.code;

export default function SellForm({ album, kinds, currencies, defaultCurrencyId, onChanged, onClose }: { album: SellAlbum | null; kinds: Kind[]; currencies: Money[]; defaultCurrencyId?: string; onChanged: () => void; onClose: (say?: string) => void }) {
  const w = useSellWords(), words = useMakeWords(), m = words.album, { t, language } = useLanguage(), id = useId(), was = currencies.find((x) => x.code === album?.currencyAbbreviation);
  const [title, setTitle] = useState(album?.title ?? ''), [about, setAbout] = useState(album?.description ?? ''), [kind, setKind] = useState(''), [price, setPrice] = useState(album?.pricePerImage != null ? String(album.pricePerImage) : ''), [money, setMoney] = useState(album ? (was ? idOf(was) : '') : defaultCurrencyId ?? idOf(currencies.find((x) => x.code === 'RWF') ?? currencies[0] ?? { code: '' } as Money));
  const [cover, setCover] = useState<File[]>([]), [files, setFiles] = useState<File[]>([]), [old, setOld] = useState(album?.images ?? []), [out, setOut] = useState<string | null>(null), [step, setStep] = useState(1), [tried, setTried] = useState<number[]>([]);
  const [busy, setBusy] = useState<'' | 'save' | 'send'>(''), [error, setError] = useState(''), [kept, setKept] = useState<string | null>(null);
  const coverSeen = useSeen(cover)[0] ?? album?.coverImage ?? undefined, seen = useSeen(files), limit = usePaymentLimit(currencies.find((x) => idOf(x) === money)?.code), priceBad = priceError(price, limit);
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
  const few = [...old.map((o) => ({ url: o.fileUrl, out: () => setOut(o.id) })), ...seen.map((url, i) => ({ url, out: () => { if (files[i] === cover[0]) setCover([]); setFiles((f) => f.filter((_, k) => k !== i)); } }))];
  const code = currencies.find((x) => idOf(x) === money)?.code ?? null, sum = Number(price) > 0 ? priced(Number(price), code, language) : '', photosBad = !few.length ? w.need.photos : '', nameBad = !title.trim() ? w.need.title : !album && !kind ? w.need.kind : '', costBad = !price ? w.need.price : priceBad ? t(priceBad) : !money ? w.need.money : '';
  const bads = [photosBad, nameBad, costBad], say = (n: number) => (tried.includes(n) ? bads[n - 1] : ''), names = [m.steps.photos, m.steps.name, m.steps.price], heads = [[m.photos, album ? '' : m.photosLine], [album ? w.editTitle : w.newTitle, album ? '' : w.newLine], [m.price, m.priceLine]];
  const go = (n: number) => { setError(''); setStep(n); }, next = () => { if (bads[step - 1]) { setTried([...tried, step]); toWrong(); } else go(step + 1); };
  const finish = (then: 'send' | 'keep') => { const bad = bads.findIndex(Boolean); if (bad >= 0) { setTried([1, 2, 3]); go(bad + 1); return; } void save(then); }, now = JSON.stringify([title, about, kind, price, money, files.length, cover.length]), [before] = useState(now);

  return (
    <>
      {kept ? <Dialog labelledBy={id} busy={!!busy} onClose={() => onClose()} closeLabel={w.close}><h2 id={id}><Pen text={album ? w.editTitle : w.newTitle} brand={false} /></h2><p className="wrong" role="alert">{error}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={!!busy} onClick={() => onClose(w.kept)}>{w.keep}</button><button type="button" className="ln-btn ln-btn-pink" disabled={!!busy} onClick={() => { setError(''); void send(kept); }}>{busy ? w.sending : w.again}</button></div></Dialog> : (
        <Making label={(album ? w.editTitle : w.newTitle).replace(/[{}]/g, '')} thing={<Pile photos={coverSeen ? [coverSeen] : few.map((x) => x.url)} cover={0} title={named(title)} line={few.length ? m.count(few.length) : undefined} tag={sum ? m.each(sum) : ''} />} band={<Band src={coverSeen ?? few[0]?.url} title={named(title) || (album ? w.editTitle : w.newTitle).replace(/[{}]/g, '')} line={[few.length ? m.count(few.length) : '', sum].filter(Boolean).join(', ')} />}
          steps={names} step={step} onStep={go} open={!!album} wrong={bads.flatMap((x, i) => (x && tried.includes(i + 1) ? [i + 1] : []))} title={heads[step - 1][0]} line={heads[step - 1][1]} back={!album && step > 1 ? () => go(step - 1) : undefined} onClose={() => onClose()} busy={!!busy} dirty={now !== before} error={error} turn={step}
          foot={album ? <><p />{<button type="button" className="ln-btn ln-btn-pink" disabled={!!busy} onClick={() => finish('keep')}>{busy ? w.saving : w.save}</button>}</> : step < 3 ? <><p /><button type="button" className="ln-btn ln-btn-pink" onClick={next}>{words.next}</button></> : <><button type="button" className="ln-btn ln-btn-line" disabled={!!busy} onClick={() => finish('keep')}>{w.keep}</button><button type="button" className="ln-btn ln-btn-pink" disabled={!!busy} onClick={() => finish('send')}>{busy === 'send' ? w.sending : busy ? w.saving : w.send}</button></>}>
          {album?.contentApprovalStatus === 'REJECTED' && album.contentApprovalComment && <blockquote className="sell-back"><b>{w.why}</b>{album.contentApprovalComment}</blockquote>}
          {step === 1 && <>
            <div className="mk-field" data-bad={!!say(1) || undefined}><Lay many kind="delivery" say={w.add} line={w.drop} disabled={!!busy} onFiles={add} />{say(1) && <small className="mk-bad" role="alert">{say(1)}</small>}</div>
            {few.length > 0 && <><Lot photos={few.map((x) => x.url)} cover={album ? -1 : Math.max(0, files.indexOf(cover[0]))} onCover={album ? undefined : (i) => setCover([files[i]])} disabled={!!busy} onOut={(i) => few[i].out()} />{album && <Ask name={w.cover} hint={w.coverLine} group><Lay kind="delivery" say={coverSeen ? w.other : w.pick} seen={coverSeen} disabled={!!busy} onFiles={setCover} /></Ask>}</>}
          </>}
          {step === 2 && <>
            <Ask name={w.name} wrong={say(2) === w.need.title ? say(2) : null}><input className="mk-big" value={title} maxLength={160} disabled={!!busy} placeholder={w.nameHint} onChange={(e) => setTitle(e.target.value)} /></Ask>
            {!album && <Ask name={w.kind} wrong={say(2) === w.need.kind ? say(2) : null} group><Few look="chips" label={w.kind} value={kind || null} disabled={!!busy} onPick={setKind} options={kinds.map((k) => ({ value: k.name, label: t(k.label) }))} /></Ask>}
            <Ask name={w.about} free><textarea rows={3} value={about} disabled={!!busy} onChange={(e) => setAbout(e.target.value)} /></Ask>
          </>}
          {step === 3 && <Cost name={w.price} value={price} onChange={setPrice} money={money} onMoney={setMoney} all={currencies} disabled={!!busy} wrong={say(3) || (priceBad ? t(priceBad) : null)} />}
        </Making>
      )}
      {out && <Sure title={w.takeOut} line={w.takeOutLine} yes={w.remove} bad busy={!!busy} onNo={() => setOut(null)} onYes={() => void takeOut()} />}
    </>
  );
}
