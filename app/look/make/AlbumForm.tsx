'use client';
/**
 * Making an album and changing one, for a photographer. The photos lie in a pile that grows; photos that are sold hang in a frame with their
 * price. First it asks who they are for, because that decides everything after it. Sending, uploading and publishing are those of
 * usePhotographerEvents.
 */
import { useMemo, useState } from 'react';
import type { PhotographerEventsController } from '@/app/components/events/photographer/usePhotographerEvents';
import { useLanguage } from '@/app/context/LanguageContext';
import { isPlausibleEmail } from '@/lib/emailCheck';
import Print from '../designs/Print';
import { Sure } from '../kit';
import { Sign, named, priced } from '../parts';
import Making, { Ask, Band, Few, Lay, Pic, toWrong, useSeen } from './Making';
import { useMakeWords } from './words';

type Ctl = PhotographerEventsController;
type For = 'event' | 'own' | 'sell';
type Part = 'for' | 'photos' | 'name' | 'price' | 'see';
const KINDS = ['Wedding', 'Portrait', 'Corporate', 'Birthday', 'Concert', 'Sports', 'Fashion', 'Conference', 'Graduation', 'Festival', 'Religious', 'Cultural', 'Entertainment', 'Other'];
const NONE: File[] = [];

/** The pile on the table: the cover on top, the others looking out from under it. */
export function Pile({ photos, cover, title, line, tag }: { photos: string[]; cover: number; title: string; line?: string; /** A price: the photo hangs in a frame. */ tag?: string }) {
  const top = photos[cover] ?? photos[0], under = photos.filter((x) => x !== top).slice(0, 4);
  return (
    <div className="mk-wall">
      {tag !== undefined ? <div className="mk-framed" data-room="oak"><Print design="oak" src={top} eager><Sign name="photo" size={44} /></Print>{tag && <span key={tag} className="mk-tag">{tag}</span>}</div>
        : <div className="mk-pile">{under.map((x, i) => <span key={x} data-i={i}><Pic src={x} /></span>)}
          <span key={top ?? 'none'} data-top="">{top ? <Pic src={top} /> : <Sign name="photo" size={44} />}</span></div>}
      <p className="mk-label">{title ? <b>{title}</b> : <i />}{line && <span>{line}</span>}</p>
    </div>
  );
}

/** The photos themselves: press one and it is the cover, press its cross and it is gone. */
export function Lot({ photos, cover, onCover, onOut, disabled }: { photos: string[]; cover: number; onCover?: (i: number) => void; onOut: (i: number) => void; disabled?: boolean }) {
  const w = useMakeWords().album;
  return (
    <ul className="mk-lot">{photos.map((src, i) => (
      <li key={src} data-cover={i === cover || undefined}><button type="button" disabled={disabled || !onCover} aria-pressed={i === cover} aria-label={w.makeCover(i + 1)} onClick={() => onCover?.(i)}>
        <Pic src={src} lazy />{i === cover && <span>{w.cover}</span>}</button>
        <button type="button" className="mk-out" disabled={disabled} aria-label={w.out(i + 1)} onClick={() => onOut(i)}><Sign name="cross" size={15} /></button></li>
    ))}</ul>
  );
}

const Foot = ({ say, word, off, go }: { say: string; word: string; off: boolean; go: () => void }) => <><p role="status"><small>{say}</small></p><button type="button" className="ln-btn ln-btn-pink" disabled={off} onClick={go}>{word}</button></>;

export function NewAlbum({ ctl: c }: { ctl: Ctl }) {
  const words = useMakeWords(), w = words.album, { t, language } = useLanguage(), sale = c.sellPreset, busy = c.isUploadingAlbum;
  const [kind, setKind] = useState<For | null>(sale ? 'sell' : c.createAlbumEventId ? 'event' : null), [part, setPart] = useState<Part>(sale || c.createAlbumEventId ? 'photos' : 'for'), [seen, setSeen] = useState<Part[]>([]), [given] = useState(c.createAlbumEventId);
  const files = c.selectedFiles ?? NONE, photos = useSeen(files), event = c.events.find((e) => e.id === c.createAlbumEventId), money = c.currencies.find((m) => (m.id || m.code) === c.paidAlbumCurrencyId)?.code ?? null, price = Number(c.paidAlbumPrice) > 0 ? priced(Number(c.paidAlbumPrice), money, language) : '';
  // An event that was already chosen is always offered, whatever the list says.
  const events = useMemo(() => c.events.filter((e) => e.id === given || ((e.bookingStatus?.toUpperCase() === 'ACCEPTED' || e.status === 'completed') && c.canCreateAlbumForEvent(e.id))), [c, given]);
  const parts: Part[] = [...(sale ? [] : ['for' as const]), 'photos', 'name', ...(kind === 'sell' ? ['price' as const] : kind === 'own' ? ['see' as const] : [])], step = parts.indexOf(part) + 1, last = kind !== null && step === parts.length;
  const need: Partial<Record<Part, string>> = {};
  if (!kind) need.for = w.noKind; else if (kind === 'event' && !event) need.for = w.noEventChosen;
  if (!files.length) need.photos = w.noPhotos;
  if (!c.albumTitle.trim()) need.name = w.noName;
  if (kind === 'sell' && (!c.paidAlbumPrice || !c.paidAlbumCurrencyId)) need.price = w.noPrice; else if (kind === 'sell' && c.paidAlbumPriceMsg) need.price = t(c.paidAlbumPriceMsg);
  if (kind === 'own' && c.freeAccessMode === 'PRIVATE' && c.freeAlbumEmail && !isPlausibleEmail(c.freeAlbumEmail.trim())) need.see = w.badMail;
  const say = (p: Part) => (seen.includes(p) ? need[p] ?? null : null);

  const choose = (k: For) => { setKind(k); c.setCreateAlbumMode(k === 'event' ? 'event' : 'standalone'); if (k === 'sell' && !c.paidAlbumCurrencyId) { const m = c.currencies.find((x) => x.code === 'RWF') ?? c.currencies[0]; if (m) c.setPaidAlbumCurrencyId(m.id || m.code); } if (k !== 'event') { c.setStandaloneAlbumType(k === 'sell' ? 'PAID' : 'FREE'); if (c.createAlbumEventId) { c.setCreateAlbumEventId(''); c.setAlbumTitle(''); c.setAlbumDescription(''); c.setAlbumCategory(''); } } };
  const next = () => { if (need[part]) { setSeen((s) => [...s, part]); toWrong(); return; } setPart(parts[step]); };
  const finish = () => { const bad = parts.find((p) => need[p]); if (bad) { setSeen([...parts]); setPart(bad); return; } void c.handleCreateAlbum(); };
  const out = (i: number) => { c.setSelectedFiles((f) => (f ? f.filter((_, k) => k !== i) : f)); c.setUploadedImagePreviews((f) => f.filter((_, k) => k !== i)); c.setSelectedCoverIndex((at) => (i < at ? at - 1 : i === at ? 0 : at)); };
  const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type !== 'file') { e.preventDefault(); if (!last) next(); } };
  const heads: Record<Part, [string, string]> = { for: [w.kind, w.kindLine], photos: [w.photos, w.photosLine], name: [w.name, w.nameLine], price: [w.price, w.priceLine], see: [w.see, w.seeLine] };
  const at = /(\d+) of (\d+)/.exec(c.uploadProgress ?? ''), going = !busy ? w.count(files.length) : at ? w.up(Number(at[1]), Number(at[2])) : /Preparing/.test(c.uploadProgress ?? '') ? w.ready : w.working;
  const name = named(c.albumTitle), line = event ? w.from(named(event.title)) : files.length ? w.count(files.length) : undefined;

  return (
    <Making label={w.make} thing={<Pile photos={photos} cover={c.selectedCoverIndex} title={name} line={line} tag={kind === 'sell' ? (price ? w.each(price) : '') : undefined} />}
      band={<Band src={photos[c.selectedCoverIndex] ?? photos[0]} title={name || w.make} line={files.length ? w.count(files.length) : line} />}
      steps={parts.map((p) => w.steps[p])} step={step} onStep={(n) => setPart(parts[n - 1])} wrong={parts.flatMap((p, i) => (say(p) ? [i + 1] : []))} title={heads[part][0]} line={heads[part][1]} back={step > 1 ? () => setPart(parts[step - 2]) : undefined}
      onClose={() => c.setShowCreateAlbumModal(false)} busy={busy} dirty={files.length > 0} turn={part} foot={<Foot say={files.length || busy ? going : ''} word={busy ? w.working : !last ? words.next : kind === 'sell' ? w.doneSell : w.done} off={busy} go={last ? finish : next} />}>
      <div onKeyDown={enter}>
        {part === 'for' && <>
          <div className="mk-field">{!kind && say('for') && <small className="mk-bad" role="alert">{say('for')}</small>}<Few label={w.steps.for} value={kind} onPick={choose} options={[{ value: 'event', label: w.forEvent, note: w.forEventLine, sign: 'calendar' }, { value: 'own', label: w.own, note: w.ownLine, sign: 'gift' }, { value: 'sell', label: w.sell, note: w.sellLine, sign: 'money' }]} /></div>
          {kind === 'event' && <Ask name={w.event} hint={events.length ? w.eventLine : undefined} wrong={events.length ? say('for') : null} group>{events.length ? <ul className="mk-shoots">{events.map((e) => (
            <li key={e.id}><button type="button" aria-pressed={e.id === c.createAlbumEventId} onClick={() => void c.handleEventSelectForAlbum(e.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {e.coverImage ? <img src={e.coverImage} alt="" loading="lazy" onError={(x) => { x.currentTarget.hidden = true; }} /> : <i aria-hidden="true" />}
              <span><b>{named(e.title)}</b><small>{[e.date && new Date(`${String(e.date).slice(0, 10)}T12:00`).toLocaleDateString(language, { day: 'numeric', month: 'long' }), named(e.clientName)].filter(Boolean).join(', ')}</small></span></button></li>
          ))}</ul> : <p className="mk-tip">{w.noEvent}</p>}</Ask>}
        </>}
        {part === 'photos' && <>
          <div className="mk-field" data-bad={!!say('photos') || undefined}><Lay many kind="delivery" say={w.add} line={w.addLine} disabled={busy} onChange={c.handleFileSelect} />{say('photos') && <small className="mk-bad" role="alert">{say('photos')}</small>}</div>
          {photos.length > 0 && <Lot photos={photos} cover={c.selectedCoverIndex} disabled={busy} onCover={c.setSelectedCoverIndex} onOut={out} />}
        </>}
        {part === 'name' && <Told title={c.albumTitle} setTitle={c.setAlbumTitle} wrong={say('name')} about={c.albumDescription} setAbout={c.setAlbumDescription} kind={c.albumCategory} setKind={c.setAlbumCategory} pick={kind !== 'event'} disabled={busy}>
          {kind !== 'event' && <div className="mk-two"><Ask name={w.day} free><input type="date" value={c.standaloneDate} disabled={busy} onChange={(e) => c.setStandaloneDate(e.target.value)} /></Ask><Ask name={w.place} free><input value={c.standaloneLocation} disabled={busy} placeholder={w.placeLike} onChange={(e) => c.setStandaloneLocation(e.target.value)} /></Ask></div>}
        </Told>}
        {part === 'price' && <><Cost name={w.steps.price} value={c.paidAlbumPrice} onChange={c.setPaidAlbumPrice} money={c.paidAlbumCurrencyId} onMoney={c.setPaidAlbumCurrencyId} all={c.currencies} wrong={say('price') ?? (c.paidAlbumPrice && c.paidAlbumPriceMsg ? t(c.paidAlbumPriceMsg) : null)} disabled={busy} /><p className="mk-tip">{w.sold}</p></>}
        {part === 'see' && <>
          <Ask name={w.steps.see} group><Few label={w.steps.see} value={c.freeAccessMode} disabled={busy} onPick={(v) => c.setFreeAccessMode(v)} options={[{ value: 'PRIVATE' as const, label: w.seePriv, note: w.seePrivLine, sign: 'lock' }, { value: 'PUBLIC' as const, label: w.seePub, note: w.seePubLine, sign: 'people' }]} /></Ask>
          {c.freeAccessMode === 'PRIVATE' && <><Ask name={w.mail} free hint={w.mailLine} wrong={say('see')}><input type="email" value={c.freeAlbumEmail} disabled={busy} onChange={(e) => c.setFreeAlbumEmail(e.target.value)} /></Ask>
            <details className="mk-more"><summary>{w.limit}</summary><div><Ask name={w.cap} hint={w.capLine}><input inputMode="numeric" value={c.freeMaxDownloads} disabled={busy} onChange={(e) => c.setFreeMaxDownloads(e.target.value.replace(/\D/g, ''))} /></Ask>
              <Cost name={w.extra} value={c.freeExtraPrice} onChange={c.setFreeExtraPrice} money={c.freeExtraCurrencyId || c.paidAlbumCurrencyId} onMoney={c.setFreeExtraCurrencyId} all={c.currencies} disabled={busy} /></div></details></>}
          <p className="mk-tip">{w.stays}</p>
        </>}
      </div>
    </Making>
  );
}

function Told({ title, setTitle, wrong, about, setAbout, kind, setKind, pick, disabled, children }: { title: string; setTitle: (v: string) => void; wrong?: string | null; about: string; setAbout: (v: string) => void; kind: string; setKind: (v: string) => void; /** The kind can be chosen; that of an event is known. */ pick: boolean; disabled?: boolean; children?: React.ReactNode }) {
  const w = useMakeWords().album, { t } = useLanguage(), kinds = kind && !KINDS.includes(kind) ? [...KINDS, kind] : KINDS;
  return (
    <>
      <Ask name={w.title} wrong={wrong}><input className="mk-big" value={title} maxLength={160} disabled={disabled} placeholder={w.titleLike} aria-invalid={!!wrong} onChange={(e) => setTitle(e.target.value)} /></Ask>
      <Ask name={w.say} free><textarea rows={3} value={about} disabled={disabled} placeholder={w.sayLike} onChange={(e) => setAbout(e.target.value)} /></Ask>
      {pick && <Ask name={w.kindOf} free group><Few look="chips" label={w.kindOf} value={kind || null} disabled={disabled} onPick={setKind} options={kinds.map((k) => ({ value: k, label: t(k) }))} /></Ask>}
      {children}
    </>
  );
}

/** A sum and its money, side by side. */
export function Cost({ name, value, onChange, money, onMoney, all, wrong, disabled }: { name: string; value: string; onChange: (v: string) => void; money: string; onMoney: (v: string) => void; all: { id?: string; code: string }[]; wrong?: string | null; disabled?: boolean }) {
  const w = useMakeWords().event;
  return (
    <div className="mk-price"><Ask name={name} wrong={wrong}><input className="mk-sum" inputMode="decimal" value={value} disabled={disabled} placeholder="0" aria-invalid={!!wrong} onChange={(e) => onChange(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))} /></Ask>
      <Ask name={w.money}><select data-money="" value={money} disabled={disabled} onChange={(e) => onMoney(e.target.value)}>{!money && <option value="" />}{all.map((m) => <option key={m.id || m.code} value={m.id || m.code} data-code={m.code}>{m.code}</option>)}</select></Ask></div>
  );
}

export function ChangeAlbum({ ctl: c }: { ctl: Ctl }) {
  const words = useMakeWords(), w = words.album, a = c.selectedAlbum!, [part, setPart] = useState<'photos' | 'name'>('photos'), [busy, setBusy] = useState(false), [out, setOut] = useState<number | null>(null), parts = ['photos', 'name'] as const;
  const now = JSON.stringify([c.editTitle, c.editDescription, c.editCategory, c.editImages[c.editCoverIndex]]), [was] = useState(now);
  const working = async (go: () => Promise<unknown>) => { setBusy(true); try { await go(); } finally { setBusy(false); } }, name = named(c.editTitle), noName = !c.editTitle.trim() ? w.noName : null;
  return (
    <>
      <Making label={w.change} thing={<Pile photos={c.editImages} cover={c.editCoverIndex} title={name} line={a.eventTitle ? w.from(named(a.eventTitle)) : w.count(c.editImages.length)} />}
        band={<Band src={c.editImages[c.editCoverIndex]} title={name || w.change} line={w.count(c.editImages.length)} />}
        steps={parts.map((p) => w.steps[p])} step={parts.indexOf(part) + 1} open onStep={(n) => setPart(parts[n - 1])} wrong={noName ? [2] : []} title={part === 'photos' ? w.photos : w.name} line={part === 'photos' ? w.photosLine : w.nameLine} turn={part}
        onClose={() => c.setShowAlbumEditModal(false)} busy={busy} dirty={now !== was} foot={<Foot say={busy ? w.working : part === 'photos' ? w.atOnce : ''} word={words.save} off={busy || !c.editImages.length} go={() => { if (noName) setPart('name'); else void c.handleSaveEdit(); }} />}>
        {part === 'photos' ? <>
          <div className="mk-field"><Lay many kind="delivery" say={busy ? w.working : w.add} line={w.addLine} disabled={busy} onChange={(e) => void working(() => c.handleEditFileAdd(e))} /></div>
          <Lot photos={c.editImages} cover={c.editCoverIndex} disabled={busy} onCover={c.setEditCoverIndex} onOut={setOut} />
        </> : <Told title={c.editTitle} setTitle={c.setEditTitle} wrong={noName} about={c.editDescription} setAbout={c.setEditDescription} kind={c.editCategory} setKind={c.setEditCategory} pick disabled={busy} />}
      </Making>
      {out !== null && <Sure title={w.outSure} line={w.outLine} yes={w.outYes} bad busy={busy} onNo={() => setOut(null)} onYes={() => { const i = out; void working(() => c.handleEditImageRemove(i)).then(() => setOut(null)); }} />}
    </>
  );
}
