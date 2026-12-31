'use client';
/** The small windows of the events and the albums: a question before a step, a link to give away, an album on its way, what to sell. */
import { useSearchParams } from 'next/navigation';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import Dialog from '../Dialog';
import { Share, useKitWords } from '../kit';
import { Pen, Sign, named, type SignName } from '../parts';
import { Pic } from './Making';

const WORDS = {
  en: { share: 'Invite {people}', shareLine: 'Whoever opens this link comes to your event.', send: 'Send the {photos}', to: (n: string) => `To ${n}`, whom: 'the person who booked you', sendLine: 'They get a letter, look at everything and download it. You can still change the album for a few days.', go: 'Send it now', again: 'Send the letter again', againLine: 'The letter with the code goes to this address once more.', sent: 'It has arrived', sentLine: 'This album was sent already.', nobody: 'Nobody was invited by email. Share the code or the link instead.', sell: 'What do you {sell}?', moments: 'Moments of an event', momentsLine: 'Guests find themselves by their face and buy the photos they are in.', work: 'Your own work', workLine: 'Landscapes, sports, culture, clips from the air. We look at it before it goes on sale.', count: (n: number) => (n === 1 ? '1 photo' : `${n} photos`), sending: 'Sending', begin: 'What shall we do {first}?', beginLine: 'You can do all of it later too.', look: 'I look around first', never: 'Do not ask me again' },
  fr: { share: 'Invitez du {monde}', shareLine: 'Qui ouvre ce lien arrive à votre événement.', send: 'Envoyer les {photos}', to: (n: string) => `À ${n}`, whom: 'la personne qui vous a réservé', sendLine: 'La personne reçoit une lettre, regarde tout et télécharge. Vous pouvez encore changer l’album pendant quelques jours.', go: 'Envoyer maintenant', again: 'Renvoyer la lettre', againLine: 'La lettre avec le code part encore une fois à cette adresse.', sent: 'Il est arrivé', sentLine: 'Cet album a déjà été envoyé.', nobody: 'Personne n’a été invité par email. Partagez plutôt le code ou le lien.', sell: 'Que {vendez}-vous ?', moments: 'Les moments d’un événement', momentsLine: 'Les invités se retrouvent par leur visage et achètent les photos où ils sont.', work: 'Votre propre travail', workLine: 'Paysages, sport, culture, images du ciel. Nous le regardons avant la vente.', count: (n: number) => (n === 1 ? '1 photo' : `${n} photos`), sending: 'Envoi', begin: 'Que faisons-nous {d’abord} ?', beginLine: 'Tout le reste peut attendre.', look: 'Je regarde d’abord', never: 'Ne plus me demander' },
  es: { share: 'Invita a la {gente}', shareLine: 'Quien abra este enlace llega a tu evento.', send: 'Enviar las {fotos}', to: (n: string) => `A ${n}`, whom: 'la persona que te reservó', sendLine: 'Recibe una carta, lo mira todo y lo descarga. Todavía puedes cambiar el álbum durante unos días.', go: 'Enviar ahora', again: 'Enviar la carta otra vez', againLine: 'La carta con el código sale otra vez a esta dirección.', sent: 'Ya llegó', sentLine: 'Este álbum ya se envió.', nobody: 'No se invitó a nadie por email. Comparte el código o el enlace.', sell: '¿Qué {vendes}?', moments: 'Momentos de un evento', momentsLine: 'Los invitados se encuentran por su cara y compran las fotos en que salen.', work: 'Tu propio trabajo', workLine: 'Paisajes, deporte, cultura, imágenes desde el aire. Lo miramos antes de ponerlo a la venta.', count: (n: number) => (n === 1 ? '1 foto' : `${n} fotos`), sending: 'Enviando', begin: '¿Qué hacemos {primero}?', beginLine: 'Todo lo demás puede esperar.', look: 'Primero miro', never: 'No preguntarme más' },
};
export const SMALL_WORDS = WORDS;

/** Before a step, or after it: what happens, in one sentence, and the answers. */
export function Confirm({ title, intro, detail, tone, closeLabel, primary, onClose }: { title: string; intro: ReactNode; detail?: ReactNode; tone: 'success' | 'warning' | 'danger' | 'info'; closeLabel: string; primary?: { label: string; onClick: () => void; tone?: string }; onClose: () => void }) {
  const id = useId(), k = useKitWords(), { t } = useLanguage(), bad = (primary?.tone ?? tone) === 'danger';
  return (
    <Dialog labelledBy={id} onClose={onClose} closeLabel={k.close}><h2 id={id}>{t(title)}</h2><div className="mk-say" data-translate=""><p>{intro}</p>{detail && <p>{detail}</p>}</div>
      <div className="dg-acts">{primary ? <><button type="button" className="ln-btn ln-btn-line" onClick={onClose}>{t(closeLabel)}</button><button type="button" className={`ln-btn ${bad ? 'ln-btn-red' : 'ln-btn-pink'}`} onClick={primary.onClick}>{t(primary.label)}</button></> : <button type="button" className="ln-btn ln-btn-pink" onClick={onClose}>{t(closeLabel)}</button>}</div>
    </Dialog>
  );
}

export function ShareEvent({ event, onClose }: { event: { title: string; shareLink: string; streamInviteToken?: string | null; inviteCode?: string | null }; onClose: () => void }) {
  const w = WORDS[useLanguage().language];
  return <Share title={w.share.replace(/[{}]/g, '')} line={w.shareLine} link={event.shareLink} code={event.streamInviteToken || event.inviteCode} text={named(event.title)} file="connekyt-event.png" onClose={onClose} />;
}

type Sent = { title: string; coverImage: string; images: string[]; photoCount: number; clientName: string; recipientEmail?: string | null; isStandalone?: boolean; albumType?: string; isFreeAlbum?: boolean; sharedWithClient: boolean };
export function SendAlbum({ album: a, access, onSend, onClose }: { album: Sent; /** Who may open a free album, which can be changed here. */ access?: ReactNode; onSend: () => Promise<unknown> | void; onClose: () => void }) {
  const w = WORDS[useLanguage().language], k = useKitWords(), id = useId(), [busy, setBusy] = useState(false), free = !!(a.isStandalone || a.albumType === 'standalone') && !!a.isFreeAlbum, whom = free ? a.recipientEmail : named(a.clientName) || w.whom, over = !free && a.sharedWithClient, photos = [a.coverImage, ...a.images.filter((x) => x !== a.coverImage)].filter(Boolean).slice(0, 4);
  return (
    <Dialog labelledBy={id} onClose={onClose} busy={busy} closeLabel={k.close}>
      <div className="mk-sent" data-over={busy || over || undefined}><div className="mk-pile" aria-hidden="true">{photos.map((x, i) => <span key={x} {...(i ? { 'data-i': i - 1 } : { 'data-top': '' })}><Pic src={x} /></span>)}</div></div>
      <h2 id={id}>{over ? w.sent : <Pen text={w.send} brand={false} />}</h2><p><b>{named(a.title)}</b>, {w.count(a.photoCount)}</p>
      {access && <div data-translate="">{access}</div>}
      {whom ? <p className="mk-to"><b>{w.to(whom)}</b>{over ? w.sentLine : free ? w.againLine : w.sendLine}</p> : <p className="mk-to">{w.nobody}</p>}
      {whom && !over && <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={busy} onClick={onClose}>{k.cancel}</button><button type="button" className="ln-btn ln-btn-pink" disabled={busy} onClick={() => { setBusy(true); void Promise.resolve(onSend()).finally(() => setBusy(false)); }}>{busy ? w.sending : free ? w.again : w.go}</button></div>}
    </Dialog>
  );
}

export function WhatToSell({ onPick, onClose }: { onPick: (key: 'event' | 'content') => void; onClose: () => void }) {
  const w = WORDS[useLanguage().language], k = useKitWords(), id = useId();
  return (
    <Dialog labelledBy={id} wide onClose={onClose} closeLabel={k.close}><h2 id={id}><Pen text={w.sell} brand={false} /></h2>
      <div className="mk-rooms mk-low"><button type="button" onClick={() => onPick('event')}><Pic src="/made/plan/event.webp" /><span><b>{w.moments}</b>{w.momentsLine}</span></button><button type="button" onClick={() => onPick('content')}><Pic src="/made/plan/work.webp" /><span><b>{w.work}</b>{w.workLine}</span></button></div></Dialog>
  );
}

const BEGIN_SIGN: Record<string, SignName> = { 'go-live': 'live', 'create-event': 'calendar', 'new-album': 'money', photobook: 'book' };
/** For somebody who has made nothing yet: the few things one can begin with. */
export function Begin({ actions, forever, onForever, onPick, onClose }: { actions: { key: string; title: string; body: string }[]; forever: boolean; onForever: (on: boolean) => void; onPick: (key: string) => void; onClose: () => void }) {
  const w = WORDS[useLanguage().language], { t } = useLanguage(), k = useKitWords(), id = useId();
  return (
    <Dialog labelledBy={id} wide onClose={onClose} closeLabel={k.close}><h2 id={id}><Pen text={w.begin} brand={false} /></h2><p>{w.beginLine}</p>
      <div className="mk-cards mk-begin">{actions.map((a) => <button key={a.key} type="button" className="mk-card" onClick={() => onPick(a.key)}><Sign name={BEGIN_SIGN[a.key] ?? 'plus'} size={26} /><span><b>{t(a.title)}</b><small>{t(a.body)}</small></span><Sign name="right" size={20} /></button>)}</div>
      <div className="mk-end"><label><input type="checkbox" checked={forever} onChange={(e) => onForever(e.target.checked)} />{w.never}</label><button type="button" className="ln-text" onClick={onClose}>{w.look}</button></div></Dialog>
  );
}

/** A link of the menu that opens a window of the page one is on already: the page does not begin anew, so the address is watched. */
export function useAsked(key: string, value: string, open: () => void) {
  const asked = useSearchParams()?.get(key) === value, latest = useRef(open);
  useEffect(() => { latest.current = open; });
  useEffect(() => {
    if (!asked) return;
    const url = new URL(window.location.href); url.searchParams.delete(key); window.history.replaceState(null, '', url.pathname + url.search);
    latest.current();
  }, [asked, key]);
}
