'use client';
/**
 * One album, opened. Its first picture fills the room, then every photo, thousands if need be: only the rows on the screen are drawn.
 * Choosing, downloading and sharing used to be spread over the list, a window and this page; they are here now, where the thumb is.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { clientAlbumLink } from '@/app/components/gallery/useClientGallery';
import { useAlbumDetail } from '@/app/components/gallery/useAlbumDetail';
import { useLanguage } from '@/app/context/LanguageContext';
import { showOriginal, smallOf } from '@/lib/smallPhoto';
import { archivedOn, archiveFeeText } from '@/lib/archivedCopy';
import { rowsOf, saveSetting, useAsk } from '../ask';
import { isSingle, useAccountDesign, useDesignWords, type Design } from '../designs/designs';
import Hang from '../designs/Hang';
import Picker from '../designs/Picker';
import Print from '../designs/Print';
import { Dots, Nothing, Share, Sure, Wide } from '../kit';
import { Missing, Pen, Shape, Sign, Sum, named, priced } from '../parts';
import type { Role } from '../rooms';
import type { Row } from './Gallery';
import { fileName, savePhotos } from './save';
import Viewer from './Viewer';
import { usePhotoWords } from './words';
import './photos.css';

const Restore = dynamic(() => import('@/app/components/ArchiveRestoreFlow'), { ssr: false });
/** Rows are drawn in parts of this many; a part outside the screen costs nothing. */
const PART = 42;

export default function Album({ role }: { role: Exclude<Role, 'photographer'> }) {
  const c = useAlbumDetail(role), w = usePhotoWords(), { t, language } = useLanguage(), a = c.album, base = `/user/${role}`;
  // The page of one album does not carry its share code, the list does.
  const [list] = useAsk<Row[]>('/api/remote/customer/albums'), code = rowsOf(list).find((x) => x.id === a?.id)?.shareCode ?? null, link = clientAlbumLink({ shareCode: code });
  // An album belongs to several people, so everybody has a design of their own, kept with their account.
  const kept = `/api/remote/${role === 'client' ? 'customer' : 'coordinator'}/preferences`, [prefs] = useAsk<Record<string, string>>(kept), keepDesign = useCallback((d: Design) => saveSetting(`${kept}/album_design_${a?.id}`, d), [kept, a?.id]);
  const look = useAccountDesign(a?.id, prefs.state === 'here' ? prefs.data?.[`album_design_${a?.id}`] ?? null : undefined, keepDesign), design = look.design, dw = useDesignWords(), [picking, setPicking] = useState(false);
  const [choosing, setChoosing] = useState(false), [chosen, setChosen] = useState<Set<number>>(new Set()), [share, setShare] = useState(false), [saving, setSaving] = useState<{ at: number; of: number } | null>(null), [said, setSaid] = useState<string | null>(null), last = useRef(-1), stop = useRef(false), press = useRef(0);
  const images = useMemo(() => a?.images ?? [], [a]), name = named(a?.title);
  useEffect(() => () => { stop.current = true; }, []);
  useEffect(() => { if (!said) return; const i = window.setTimeout(() => setSaid(null), 6000); return () => window.clearTimeout(i); }, [said]);

  const toggle = (i: number, range = false) => setChosen((s) => { const n = new Set(s); if (range && last.current >= 0) { const [x, y] = [Math.min(last.current, i), Math.max(last.current, i)]; for (let k = x; k <= y; k++) n.add(k); } else if (n.has(i)) n.delete(i); else n.add(i); last.current = i; return n; });
  const hit = (i: number) => (e: MouseEvent) => { if (press.current === -1) { press.current = 0; return; } if (choosing) toggle(i, e.shiftKey); else c.openLightbox(i); };
  // A long press begins choosing, as on a phone.
  const hold = (i: number) => { window.clearTimeout(press.current); press.current = window.setTimeout(() => { press.current = -1; if (!choosing) { setChoosing(true); navigator.vibrate?.(12); } toggle(i); }, 460); }, let_ = () => { if (press.current > 0) { window.clearTimeout(press.current); press.current = 0; } };
  const save = async (which: number[]) => {
    if (saving || !which.length) return;
    stop.current = false; setSaid(null); setSaving({ at: 1, of: which.length });
    const { saved, failed } = await savePhotos(which.map((i) => ({ url: images[i].fileUrl, name: fileName(name, i + 1) })), (at) => setSaving({ at, of: which.length }), () => stop.current);
    setSaving(null); setSaid(failed.length ? w.some(failed.length) : w.saved(saved));
    if (failed.length && which.length > 1) { const bad = new Set(failed.map((f) => images.findIndex((x) => x.fileUrl === f.url))); setChosen(bad); setChoosing(true); } else { setChosen(new Set()); setChoosing(false); }
  };

  if (!a) return (
    <main className="ln kt" data-no-translate=""><div className="ln-in"><Link href={`${base}/gallery`} className="ln-text"><Sign name="left" size={18} />{w.back}</Link>{c.loading ? <div role="status"><Shape h={360} /><br /><Shape h={220} /></div> : <Missing say={<>{w.gone} {c.error && t(c.error)}</>} again={w.again} onAgain={() => void c.fetchAlbum()} />}</div></main>
  );
  const day = (d?: string | null) => { const x = d ? new Date(d) : null; return x && !Number.isNaN(+x) ? x.toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }) : ''; }, all = images.map((_, i) => i), over = !!a.expiresAt && new Date(a.expiresAt) < new Date(), hero = a.thumbnail ?? images[0]?.fileUrl;
  const parts = Array.from({ length: Math.ceil(images.length / PART) }, (_, p) => images.slice(p * PART, p * PART + PART));

  const actsOf = (i: number) => a.downloadsLocked ? null : <><button type="button" className="ln-btn ln-btn-pink" disabled={!!saving} onClick={() => void save([i])}>{w.save}</button><button type="button" className="ln-btn ln-btn-line" onClick={() => { c.closeLightbox(); setChoosing(true); setChosen((x) => new Set(x).add(i)); }}>{w.choose}</button></>;
  return (
    <main className="ln al" data-choosing={choosing || undefined} data-no-translate="">
      <header className="al-hero" data-locked={a.isLocked || undefined}>
        {hero && <Wide src={hero} />}
        <div className="ln-in"><Link href={`${base}/gallery`} className="ln-text"><Sign name="left" size={18} />{w.back}</Link>
          <h1>{a.isLocked ? <Pen text={w.sleeping} /> : name}</h1>
          <p>{a.isLocked ? <><b>{name}.</b> {w.sleepLine(archivedOn(a.lockedAt), archiveFeeText(a.archiveFee, a.archiveCurrency))}</> : [w.photos(a.photoCount || images.length), a.photographer && w.by(named(a.photographer)), day(a.date)].filter(Boolean).join(', ')}</p>
          <div className="ln-acts">
            {a.isLocked ? <button type="button" className="ln-btn ln-btn-pink" onClick={c.handleUnlock}>{w.restore}</button> : a.downloadsLocked ? a.eventId && <Link className="ln-btn ln-btn-pink" href={`${base}/events/${a.eventId}`}>{w.payRest(priced(a.balanceDue, a.balanceCurrency, language))}</Link> : images.length > 0 && <button type="button" className="ln-btn ln-btn-pink" disabled={!!saving} onClick={() => void save(all)}>{saving ? w.saving(saving.at, saving.of) : w.saveAll}</button>}
            {!a.isLocked && !a.downloadsLocked && images.length > 0 && <Link className="ln-btn hm-glass" href={`${base}/gallery?tab=photobooks&create=1&albumId=${encodeURIComponent(a.id)}`}>{w.makeBook}</Link>}
            {link && !a.isLocked && <button type="button" className="ln-btn hm-glass" onClick={() => setShare(true)}>{w.share}</button>}
            <Dots label={w.deeds(name)} deeds={[role === 'client' && { word: w.changes, sign: 'pen', href: a.eventId ? `/user/client/events?requestChanges=${encodeURIComponent(a.eventId)}` : `/user/client/events?requestChangesAlbum=${encodeURIComponent(a.id)}` }, { word: w.remove, sign: 'trash', bad: true, go: () => c.setShowDeleteConfirm(true) }]} />
          </div>
        </div>
      </header>

      {a.downloadsLocked && !a.isLocked && <div className="ln-in"><p className="al-rest" role="status"><Sign name="lock" size={24} />{w.restLine(day(a.balanceDueDate))}</p></div>}
      {!a.isLocked && (
        <section aria-label={w.photos(images.length)} className="ln-in al-room" data-room={design}>
          {images.length === 0 ? <Nothing title={w.noPhotos} line={w.noPhotosLine} /> : (
            <>
              <div className="al-tools"><p role="status">{said ?? (choosing ? w.chosen(chosen.size) : '')}</p><button type="button" className="ln-chip al-design" onClick={() => setPicking(true)}>{dw.change}</button>{!a.downloadsLocked && <button type="button" className="ln-chip" aria-pressed={choosing} onClick={() => { setChoosing(!choosing); setChosen(new Set()); }}>{choosing ? w.stop : w.choose}</button>}</div>
              {parts.map((part, p) => (
                <ul key={p} className={design === 'own' ? 'wall' : 'wall ds'} data-design={design}>
                  {part.map((m, k) => {
                    const i = p * PART + k;
                    return (
                      <li key={m.id ?? i} data-on={chosen.has(i) || undefined}>
                        <button type="button" aria-label={choosing ? w.pick(i + 1) : w.look(i + 1)} aria-pressed={choosing ? chosen.has(i) : undefined} onClick={hit(i)} onTouchStart={() => { if (!a.downloadsLocked) hold(i); }} onTouchEnd={let_} onTouchMove={let_} onContextMenu={(e) => { if (press.current) e.preventDefault(); }}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {design === 'own' ? <img src={smallOf(m.fileUrl)} alt={m.caption ?? ''} loading="lazy" decoding="async" draggable={false} onError={(e) => { showOriginal(e.currentTarget, m.fileUrl); }} /> : <Print design={design} src={smallOf(m.fileUrl)} alt={m.caption ?? ''} caption={m.caption} onError={(e) => { showOriginal(e.currentTarget, m.fileUrl); }} />}{choosing && <i><Sign name="check" size={18} /></i>}</button>
                      </li>
                    );
                  })}
                </ul>
              ))}
            </>
          )}
        </section>
      )}

      <section className="ln-in al-about" aria-labelledby="al-about"><h2 id="al-about" className="kt-h">{w.about}</h2>
        {c.actionError && <p className="wrong" role="alert">{t(c.actionError)}</p>}
        <dl className="kt-facts">
          <div><dt>{w.of}</dt><dd>{named(a.photographer)}</dd></div>{a.category && <div><dt>{w.kind}</dt><dd>{t(a.category)}</dd></div>}{a.date && <div><dt>{w.when}</dt><dd>{day(a.date)}</dd></div>}{a.eventLocation && <div><dt>{w.where}</dt><dd>{named(a.eventLocation)}</dd></div>}{a.receivedDate && <div><dt>{w.came2}</dt><dd>{day(a.receivedDate)}</dd></div>}
          {a.expiresAt && <div><dt>{w.till}</dt><dd>{day(a.expiresAt)}{over && <small>{w.over}</small>}</dd></div>}{a.downloadedCount > 0 && <div><dt>{w.downloaded}</dt><dd>{a.downloadedCount}</dd></div>}{a.favoriteCount > 0 && <div><dt>{w.liked}</dt><dd>{a.favoriteCount}</dd></div>}
          {a.payment && <div><dt>{w.pay}</dt><dd><Sum amount={a.payment.amountDue} />{a.payment.status && <small>{t(a.payment.status.charAt(0) + a.payment.status.slice(1).toLowerCase())}</small>}</dd></div>}
        </dl>
      </section>

      {choosing && <div className="al-bar" role="toolbar" aria-label={w.choose}><button type="button" className="ln-text" onClick={() => setChosen(chosen.size === images.length ? new Set() : new Set(all))}>{chosen.size === images.length ? w.nothing : w.everything}</button><b>{w.chosen(chosen.size)}</b><button type="button" className="ln-btn ln-btn-pink" disabled={!chosen.size || !!saving} onClick={() => void save([...chosen].sort((x, y) => x - y))}>{saving ? w.saving(saving.at, saving.of) : w.save}</button></div>}
      {c.lightboxIndex !== null && images.length > 0 && (isSingle(design)
        ? <Hang design={design} shots={images.map((m, i) => ({ id: m.id ?? String(i), src: m.fileUrl, caption: m.caption }))} start={c.lightboxIndex} name={name} locked="" onClose={c.closeLightbox} acts={actsOf} />
        : <Viewer shots={images.map((m) => ({ url: m.fileUrl, caption: m.caption }))} at={c.lightboxIndex} onMove={c.setLightboxIndex} onClose={c.closeLightbox} acts={actsOf(c.lightboxIndex)} />)}
      {picking && <Picker kind="album" design={design} photos={images.slice(0, 4).map((m) => smallOf(m.fileUrl))} forAll={false} busy={look.busy} failed={look.failed} onChoose={(d) => void look.choose(d)} onClose={() => setPicking(false)} />}
      {share && <Share title={w.shareTitle(name)} line={w.shareLine} link={link} code={code} text={w.shareText(name)} file={`Connekyt_${code}.png`} onClose={() => setShare(false)} />}
      {c.showDeleteConfirm && <Sure title={w.removeTitle} line={w.removeLine(name)} yes={w.removeYes} bad busy={c.actionLoading} onNo={() => c.setShowDeleteConfirm(false)} onYes={() => void c.handleDelete()} />}
      {c.showRestore && <Restore album={{ id: a.id, title: name, eventId: a.eventId, photographer: a.photographer, lockedAt: a.lockedAt, archiveFee: a.archiveFee, archiveCurrency: a.archiveCurrency }} colors={c.colors} actualTheme={c.actualTheme} onClose={() => c.setShowRestore(false)} onRestored={() => { c.setShowRestore(false); void c.fetchAlbum(); }} />}
    </main>
  );
}
