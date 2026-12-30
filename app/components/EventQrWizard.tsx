'use client';

import { isWedding } from '@/lib/wishes/naming';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { useLanguage } from '@/app/context/LanguageContext';
import { getApiUrl } from '@/lib/api';
import { wishLink } from '@/lib/live/qr';
import { brandedQrPngDataUrl, brandedQrSvg, PLAIN, type QrLook, type QrShape } from '@/lib/qr/brandedQr';
import { CAPTION_MAX, loadDesign, LOGO_MAX, readable, resetDesign, saveDesign, squareLogo } from '@/lib/qr/design';
import { lookOf } from '@/lib/qr/look';
import { getEventQrLink } from '@/lib/urls';
import { qrWords } from './qr/words';
import './qr/qr.css';

/**
 * The code of a published event: share it, dress it, print it. The code stands on a card as it will stand on a table at the event, in the look the
 * host gave it. Whoever made the event may change the look (their logo, a colour, the shape, a few words); the assigned photographer may only
 * share and print. What a code opens can not be changed: it is the event page or the wish page on Connekyt.
 *
 * It renders nothing unless `published` is true, so an unpublished event can never expose a code (the public page would not resolve anyway).
 */
type Tab = 'share' | 'design' | 'print';
const COLOURS = ['#083A85', '#14181F', '#C4066F', '#7A1A63', '#8A1F2D', '#0B5D3B', '#7A4A12', '#3B2A8C'], SHAPES: QrShape[] = ['SQUARE', 'SOFT', 'DOTS'];

export interface EventQrWizardProps {
  open: boolean;
  onClose: () => void;
  eventId: string;
  eventTitle: string;
  /** The kind of event: a wedding has wishes, every other one has moments. */
  category?: string | null;
  published: boolean;
  /** True right after a successful publish, to celebrate rather than just show. */
  justPublished?: boolean;
}

export default function EventQrWizard(props: EventQrWizardProps): React.JSX.Element | null {
  return props.open && props.published && typeof document !== 'undefined' ? createPortal(<QrWindow key={props.eventId} {...props} />, document.body) : null;
}

function QrWindow({ onClose, eventId, eventTitle, category, justPublished = false }: EventQrWizardProps) {
  const { language } = useLanguage(), w = qrWords(language, !!category && !isWedding({ title: eventTitle, category })), box = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<Tab>('share'), [opens, setOpens] = useState<'event' | 'wish'>('event'), [mine, setMine] = useState(false), [look, setLook] = useState<QrLook | null>(null), [logo, setLogo] = useState<File | 'keep' | 'remove'>('keep'), [all, setAll] = useState(false);
  const [dirty, setDirty] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null), [failed, setFailed] = useState(false);
  const link = opens === 'event' ? getEventQrLink(eventId) : wishLink(eventId), now = look ?? PLAIN;

  useEffect(() => {
    let on = true;
    void loadDesign(getApiUrl(), dashboardAuthFetch, eventId).then(async (l) => { const shown = l ?? (await lookOf(eventId, getApiUrl())); if (!on) return; setMine(!!l); setLook(shown); setAll(shown.forAll); });
    return () => { on = false; };
  }, [eventId]);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null; box.current?.focus();
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'Tab' || !box.current) return;
      const stops = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not([type="file"])')], a = document.activeElement;
      if (e.shiftKey && (a === stops[0] || a === box.current)) { e.preventDefault(); stops[stops.length - 1]?.focus(); } else if (!e.shiftKey && a === stops[stops.length - 1]) { e.preventDefault(); stops[0]?.focus(); }
    };
    document.addEventListener('keydown', keys);
    return () => { document.removeEventListener('keydown', keys); opener?.focus?.(); };
  }, [onClose]);

  const change = (p: Partial<QrLook>) => { setLook((l) => ({ ...(l ?? PLAIN), ...p })); setDirty(true); setNote(null); };
  const paint = (hex: string) => { const c = readable(hex); change({ colour: c }); if (c !== hex.toUpperCase()) setNote({ text: w.darker }); };
  const picked = async (f?: File) => {
    if (!f) return;
    if (f.size > LOGO_MAX) { setNote({ text: w.bigLogo, bad: true }); return; }
    try { change({ logo: await squareLogo(f) }); setLogo(f); } catch { setNote({ text: w.badLogo, bad: true }); }
  };
  const run = async (job: () => Promise<QrLook>, done: string) => {
    setBusy(true); setNote(null);
    try { const l = await job(); setLook(l); setAll(l.forAll); setLogo('keep'); setDirty(false); setNote({ text: done }); } catch (e) { setNote({ text: (e as Error).message && !/fetch|network/i.test((e as Error).message) ? (e as Error).message : w.offline, bad: true }); } finally { setBusy(false); }
  };

  const png = useCallback((width: number) => brandedQrPngDataUrl(link, { width, look: now }), [link, now]);
  const copy = async () => { try { await navigator.clipboard.writeText(link); setNote({ text: w.copied }); } catch { setNote({ text: w.noCopy, bad: true }); } };
  const share = async () => { if (navigator.share) try { await navigator.share({ title: eventTitle, url: link }); return; } catch { return; } await copy(); };
  const save = async () => { try { const a = document.createElement('a'); a.href = await png(1200); a.download = `${eventTitle.replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 60) || 'event'}-${opens}-qr.png`; a.click(); } catch { setFailed(true); } };
  const print = async () => {
    const p = window.open('', '_blank', 'width=800,height=1000');
    if (!p) { setNote({ text: w.popup, bad: true }); return; }
    try { poster(p, eventTitle, await png(1200), opens === 'event' ? w.scanEvent : w.scanWish, w.phone, now.colour); } catch { p.close(); setFailed(true); }
  };
  let svg = ''; try { svg = look ? brandedQrSvg(link, { look: now }) : ''; } catch { svg = ''; }

  return (
    <div className="qd" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div ref={box} className="qd-box" role="dialog" aria-modal="true" aria-labelledby="event-qr-title" tabIndex={-1}>
        <div className="qd-stage" style={{ '--ink': now.colour } as React.CSSProperties}>
          <figure className="qd-stand">
            <b>{eventTitle}</b>
            {failed ? <p role="alert">{w.failed}</p> : svg ? <div className="qd-code" role="img" aria-label={opens === 'event' ? w.forEvent : w.forWish} dangerouslySetInnerHTML={{ __html: svg }} /> : <div className="qd-code" aria-busy="true" role="status">{w.drawing}</div>}
            <figcaption>{now.caption || (opens === 'event' ? w.scanEvent : w.scanWish)}</figcaption>
          </figure>
          <div className="qd-opens" role="group" aria-label={w.pick}>{(['event', 'wish'] as const).map((k) => <button key={k} type="button" className="qd-b" aria-pressed={opens === k} onClick={() => setOpens(k)}>{k === 'event' ? w.forEvent : w.forWish}</button>)}</div>
        </div>

        <div className="qd-side">
          <h2 id="event-qr-title">{justPublished ? w.live : w.title}</h2>
          {justPublished && <p>{w.approve}</p>}
          <div className="qd-tabs" role="tablist">{(['share', ...(mine ? ['design'] : []), 'print'] as Tab[]).map((k) => <button key={k} type="button" className="qd-b" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{w.tabs[k]}</button>)}</div>

          {tab === 'share' && <div className="qd-go"><p>{w.note}</p><button type="button" className="qd-btn qd-pink" onClick={() => void share()}>{w.share}</button><button type="button" className="qd-btn" onClick={() => void copy()}>{w.copy}</button><button type="button" className="qd-btn" disabled={!look} onClick={() => void save()}>{w.download}</button></div>}
          {tab === 'print' && <div className="qd-go"><p>{w.printNote}</p><button type="button" className="qd-btn qd-pink" disabled={!look} onClick={() => void print()}>{w.print}</button></div>}
          {tab === 'design' && (
            <div className="qd-form">
              <div className="qd-logo" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void picked(e.dataTransfer.files?.[0]); }}>
                <button type="button" className="qd-drop" aria-label={now.logo ? w.swap : w.add} onClick={() => file.current?.click()}>{now.logo ? <img src={now.logo} alt="" /> : <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>}</button>
                <div><b>{w.logo}</b><small>{w.logoHint}</small><p><button type="button" className="qd-text" onClick={() => file.current?.click()}>{now.logo ? w.swap : w.add}</button>{now.logo && <button type="button" className="qd-text" onClick={() => { change({ logo: null }); setLogo('remove'); }}>{w.remove}</button>}</p></div>
                <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { void picked(e.target.files?.[0]); e.target.value = ''; }} />
              </div>
              <fieldset><legend>{w.colour}</legend><div className="qd-colours">{COLOURS.map((c) => <button key={c} type="button" className="qd-b" aria-label={c} aria-pressed={now.colour === c} style={{ '--c': c } as React.CSSProperties} onClick={() => paint(c)} />)}<label title={w.own} data-on={!COLOURS.includes(now.colour) || undefined}><input type="color" aria-label={w.own} value={now.colour} onChange={(e) => paint(e.target.value)} /></label></div></fieldset>
              <fieldset><legend>{w.shape}</legend><div className="qd-shapes">{SHAPES.map((k) => <button key={k} type="button" className="qd-b" aria-pressed={now.shape === k} data-k={k} onClick={() => change({ shape: k })}><i aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <u key={i} data-off={[1, 5, 6].includes(i) || undefined} />)}</i>{w.shapes[k]}</button>)}</div></fieldset>
              <label className="qd-word"><span>{w.caption}<small>{(now.caption ?? '').length} / {CAPTION_MAX}</small></span><input type="text" maxLength={CAPTION_MAX} value={now.caption ?? ''} placeholder={w.captionHint} onChange={(e) => change({ caption: e.target.value.replace(/^\p{Ll}/u, (x) => x.toUpperCase()) })} /></label>
              <label className="qd-all"><input type="checkbox" checked={all} onChange={(e) => { setAll(e.target.checked); setDirty(true); }} /><span><b>{w.all}</b><small>{w.allHint}</small></span></label>
              <div className="qd-end"><button type="button" className="qd-btn qd-pink" disabled={busy || !dirty} onClick={() => void run(() => saveDesign(getApiUrl(), dashboardAuthFetch, eventId, now, logo, all), all ? w.savedAll : w.saved)}>{busy ? w.saving : w.save}</button>{now.custom && <button type="button" className="qd-text" disabled={busy} onClick={() => void run(() => resetDesign(getApiUrl(), dashboardAuthFetch, eventId, look?.forAll ?? false), w.resetDone)}>{w.reset}</button>}</div>
              <p className="qd-safe">{w.safe}</p>
            </div>
          )}
          <p className="qd-note" role="status" data-bad={note?.bad || undefined}>{note?.text ?? (dirty && tab !== 'design' ? w.change : '')}</p>
        </div>
        <button type="button" className="qd-x" onClick={onClose} aria-label={w.close}><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="m2 2 12 12M14 2 2 14" /></svg></button>
      </div>
    </div>
  );
}

/** Written with the document's own functions, never as HTML text, because the title is somebody's own words. */
function poster(p: Window, title: string, src: string, say: string, small: string, ink: string) {
  const d = p.document, el = (tag: string, text?: string) => { const x = d.createElement(tag); if (text) x.textContent = text; return x; };
  d.title = title;
  const style = el('style', `@page { margin: 14mm; } body { margin: 0; min-height: 94vh; display: grid; place-content: center; justify-items: center; gap: 22px; text-align: center; font-family: 'Pragati Narrow', 'Arial Narrow', Arial, sans-serif; color: ${ink}; } h1 { max-width: 15em; margin: 0; font-size: 52px; line-height: 1.08; } img { width: min(72vw, 560px); } p { margin: 0; font-size: 34px; font-weight: 700; } small { font-size: 19px; color: #56607a; }`), img = el('img') as HTMLImageElement;
  img.alt = say; img.onload = () => { p.focus(); p.print(); }; img.src = src;
  d.head.append(style); d.body.append(el('h1', title), img, el('p', say), el('small', small));
}
