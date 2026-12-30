'use client';
/** Parts that several sections share: the top of a page, finding something, a question before a serious step, sharing, a small menu, an empty place. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { brandedQrPngDataUrl, brandedQrSvg } from '@/lib/qr/brandedQr';
import Dialog from './Dialog';
import { Pen, Sign, type SignName } from './parts';
import './kit.css';

const WORDS = {
  en: { cancel: 'Cancel', close: 'Close', copy: 'Copy the link', copied: 'Copied', code: 'Code', link: 'Link', send: 'Send it with', other: 'Another app', qr: 'Save the QR code', scan: 'Or let somebody scan this', more: 'More to do', email: 'Email' },
  fr: { cancel: 'Annuler', close: 'Fermer', copy: 'Copier le lien', copied: 'Copié', code: 'Code', link: 'Lien', send: 'Envoyer avec', other: 'Une autre application', qr: 'Enregistrer le code QR', scan: 'Ou faites scanner ceci', more: 'Autres actions', email: 'E-mail' },
  es: { cancel: 'Cancelar', close: 'Cerrar', copy: 'Copiar el enlace', copied: 'Copiado', code: 'Código', link: 'Enlace', send: 'Enviar con', other: 'Otra aplicación', qr: 'Guardar el código QR', scan: 'O que alguien escanee esto', more: 'Más acciones', email: 'Correo' },
};
export const KIT_WORDS = WORDS;
export const useKitWords = () => WORDS[useLanguage().language];

export function Top({ title, line, children, back }: { title: string; line?: ReactNode; children?: ReactNode; back?: ReactNode }) {
  return <header className="kt-top">{back}<div><h1><Pen text={title} /></h1>{line && <p>{line}</p>}</div>{children && <div className="ln-acts">{children}</div>}</header>;
}

/** A picture as wide as the room, whatever its shape: sharp on one side, and its own colours, soft, across the rest. An upright one is not blown up to a chin. */
export const Wide = ({ src }: { src: string }) => (
  <span className="kt-wide" aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt="" /><img src={src} alt="" fetchPriority="high" onError={(e) => { e.currentTarget.parentElement!.hidden = true; }} />
  </span>
);

export function Find({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return <label className="kt-find"><Sign name="search" size={19} /><span className="ln-hear">{label}</span><input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} /></label>;
}
export function Pick<T extends string>({ value, onChange, label, options }: { value: T; onChange: (v: T) => void; label: string; options: [T, string][] }) {
  return <label className="kt-pick"><span className="ln-hear">{label}</span><select value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>;
}
export function Choice<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; label?: string; options: [T, string, number?][] }) {
  return <div className="ln-chips" role="group" aria-label={label}>{options.map(([k, t, n]) => <button key={k} type="button" className="ln-chip" aria-pressed={value === k} onClick={() => onChange(k)}>{t}{n !== undefined ? ` ${n}` : ''}</button>)}</div>;
}

export function Nothing({ title, line, children }: { title: string; line?: ReactNode; children?: ReactNode }) {
  return <div className="kt-none"><h2><Pen text={title} brand={false} /></h2>{line && <p>{line}</p>}{children && <div className="ln-acts">{children}</div>}</div>;
}

/** Before a serious step: what will happen, in one sentence, and two answers. */
export function Sure({ title, line, yes, bad = false, busy = false, error, onYes, onNo, children }: { title: string; line: ReactNode; yes: string; bad?: boolean; busy?: boolean; error?: string | null; onYes: () => void; onNo: () => void; children?: ReactNode }) {
  const id = useId(), w = useKitWords();
  return (
    <Dialog labelledBy={id} onClose={onNo} busy={busy} closeLabel={w.close}><h2 id={id}><Pen text={title} brand={false} /></h2><p>{line}</p>{children}{error && <p className="wrong" role="alert">{error}</p>}
      <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={busy} onClick={onNo}>{w.cancel}</button><button type="button" className={`ln-btn ${bad ? 'ln-btn-red' : 'ln-btn-pink'}`} disabled={busy} onClick={onYes}>{yes}</button></div></Dialog>
  );
}

export type Deed = { word: string; sign?: SignName; bad?: boolean; off?: boolean; href?: string; go?: () => void };
/** The things done now and then, behind three dots. Arrows move through it, Escape closes it and gives the focus back. */
export function Dots({ deeds, label }: { deeds: (Deed | false | null | undefined)[]; label?: string }) {
  const w = useKitWords(), [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), list = deeds.filter((d): d is Deed => !!d);
  useEffect(() => {
    if (!open) return;
    const items = () => [...box.current!.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    items()[0]?.focus();
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const keys = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); box.current?.querySelector('button')?.focus(); }
      const all = items(), i = all.indexOf(document.activeElement as HTMLElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); all[(i + 1) % all.length]?.focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); all[(i - 1 + all.length) % all.length]?.focus(); } else if (e.key === 'Tab') setOpen(false);
    };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', keys, true);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', keys, true); };
  }, [open]);
  if (!list.length) return null;
  return (
    <div ref={box} className="kt-dots"><button type="button" className="kt-round" aria-haspopup="menu" aria-expanded={open} aria-label={label ?? w.more} onClick={() => setOpen(!open)}><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.1" /><circle cx="12" cy="12" r="2.1" /><circle cx="19" cy="12" r="2.1" /></svg></button>
      {open && <div role="menu" className="kt-menu">{list.map((d) => d.href ? <a key={d.word} role="menuitem" tabIndex={-1} href={d.href} data-bad={d.bad || undefined}>{d.sign && <Sign name={d.sign} size={19} />}{d.word}</a> : <button key={d.word} type="button" role="menuitem" tabIndex={-1} disabled={d.off} data-bad={d.bad || undefined} onClick={() => { setOpen(false); d.go?.(); }}>{d.sign && <Sign name={d.sign} size={19} />}{d.word}</button>)}</div>}</div>
  );
}

/** A link to give away: copied, sent, or held up as a code to scan. */
export function Share({ title, line, link, code, text, file, onClose }: { title: string; line?: string; link: string; code?: string | null; text: string; file: string; onClose: () => void }) {
  const id = useId(), w = useKitWords(), [copied, setCopied] = useState(false), [can, setCan] = useState(false), u = encodeURIComponent(link), t = encodeURIComponent(text);
  useEffect(() => { setCan(typeof navigator.share === 'function'); }, []);
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); window.setTimeout(() => setCopied(false), 2400); } catch { /* the link can still be marked by hand */ } };
  const save = async () => { const a = document.createElement('a'); a.href = await brandedQrPngDataUrl(link, { width: 960 }); a.download = file; a.click(); };
  return (
    <Dialog labelledBy={id} onClose={onClose} closeLabel={w.close}><h2 id={id}>{title}</h2>{line && <p>{line}</p>}
      <div className="kt-share"><span className="kt-qr" role="img" aria-label={w.scan} dangerouslySetInnerHTML={{ __html: brandedQrSvg(link) }} />
        <div>{code && <p>{w.code}<b>{code}</b></p>}<p>{w.scan}</p><button type="button" className="ln-text" onClick={() => void save()}>{w.qr}</button></div></div>
      <div className="kt-link"><input readOnly value={link} aria-label={w.link} onFocus={(e) => e.target.select()} /><button type="button" className="ln-btn ln-btn-pink" onClick={() => void copy()}>{copied ? w.copied : w.copy}</button></div>
      <p className="ln-hear" role="status">{copied ? w.copied : ''}</p>
      <div className="ln-chips kt-send"><span>{w.send}</span>
        <a className="ln-chip" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${t}%20${u}`}>WhatsApp</a><a className="ln-chip" target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${u}`}>Facebook</a><a className="ln-chip" target="_blank" rel="noopener noreferrer" href={`https://twitter.com/intent/tweet?url=${u}&text=${t}`}>X</a><a className="ln-chip" href={`mailto:?subject=${t}&body=${t}%20${u}`}>{w.email}</a>
        {can && <button type="button" className="ln-chip" onClick={() => void navigator.share({ title: text, url: link }).catch(() => {})}>{w.other}</button>}</div>
    </Dialog>
  );
}
