'use client';
/**
 * One photobook. Finished, it lies in its wooden box and is opened like a present. Unfinished, its photos lie loose on a cutting mat.
 * Beside it stands the one thing there is to do now. Same steps, same questions and same rules as before (useBook).
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useState, type CSSProperties, type DragEvent } from 'react';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { currencyCodeById } from '@/lib/currencyRates';
import { pbCopy, photoCountLabel, type CopyKey } from '@/lib/photobookCopy';
import { keepLook, sourcesOf, statusInfo, timelineOf } from '@/lib/photobooks';
import Dialog from '../Dialog';
import { Missing, Pen, Shape, Sign, Sum, named } from '../parts';
import type { Role } from '../rooms';
import { isDesign, isSingle, useDesign, useDesignWords, type Design } from '../designs/designs';
import Hang from '../designs/Hang';
import Picker from '../designs/Picker';
import Print from '../designs/Print';
import Volume from '../designs/Volume';
import Box from './Box';
import { bodyOf } from './pages';
import { useBook, type Ask } from './useBook';
import { useBookWords } from './words';
import './book.css';

const Reader = dynamic(() => import('./Reader'), { ssr: false });

export default function BookPage({ role }: { role: Role }) {
  const router = useRouter(), w = useBookWords(), { language } = useLanguage(), { formatPrice, currencies } = useCurrency(), b = useBook(role), t = (k: CopyKey, p?: Record<string, string | number>) => pbCopy(language, k, p);
  const [open, setOpen] = useState(false), [reading, setReading] = useState<number | null>(null), [note, setNote] = useState<string | null>(null), [seen, setSeen] = useState<number | null>(null), [held, setHeld] = useState<number | null>(null), [pull, setPull] = useState(0);
  const forAll = useCallback((d: Design) => keepLook(b.book!, role, d !== 'own' ? d : b.book!.layout === 'gallery-wall' ? 'gallery-wall' : 'grid'), [b.book, role]), look = useDesign('book', b.book?.id, b.book?.layout, b.received ? undefined : forAll), dw = useDesignWords(), [picking, setPicking] = useState(false);
  const { book, photos } = b, back = `/user/${role}/photobooks${b.received ? '?received=1' : ''}`, leave = () => router.push(back);

  if (!book) return (
    <main className="ln bk" data-no-translate="" data-body="bench"><div className="bk-room"><div className="ln-in"><Link href={back} className="ln-text"><Sign name="left" size={18} />{w.back}</Link>
      {b.missing ? <Missing say={<>{w.gone} {b.missing}</>} again={w.again} onAgain={() => void b.load()} /> : <div role="status" aria-label={w.back}><Shape h={46} w="min(320px, 80%)" /><br /><Shape h={300} /></div>}</div></div></main>
  );

  const info = statusInfo(book, b.side), state = info.raw ?? t(info.key as CopyKey), name = named(book.name), who = named(book.toName ?? book.senderName ?? ''), other = named(b.received ? book.senderName : book.toName), isEvent = !!book.eventId, body = b.received && b.canEdit ? 'bench' : bodyOf(book);
  const code = currencyCodeById(currencies, book.currencyId), day = (iso?: string) => { const d = iso ? new Date(iso) : null; return d && !Number.isNaN(+d) ? d.toLocaleDateString(language, { day: 'numeric', month: 'short' }) : ''; };
  const wait = b.action !== 'wait' ? '' : b.received ? t(book.status === 'PENDING_PAYMENT' ? 'w_pay_photog' : 'w_review_photog') : t(book.status === 'PHOTOGRAPHER_EDITING' ? 'w_editing' : 'w_with', { name: who || '…' });
  const payAt = `/user/${role === 'event-coordinator' ? 'event-coordinator' : 'client'}/payments/${book.paymentDeclarationId}`;
  const ASK: Record<Ask, [string, string, string]> = {
    send: [t('confirm_send_title'), t('confirm_send_body'), t('act_send')], accept: [t('act_accept'), isEvent ? t('accept_event') : t('accept_plain'), t('act_accept')], resubmit: [t('confirm_resubmit_title'), t('confirm_resubmit_body'), t('act_resubmit')], close: [t('confirm_close_title'), t('act_close_body'), t('act_close')], delete: [t('confirm_delete_title'), t('confirm_delete_body'), t('act_delete')],
  };
  const drop = (to: number) => (e: DragEvent) => { e.preventDefault(); if (held !== null) b.place(held, to); setHeld(null); };

  // Tied up or on the workbench a book has no design yet: what there is to do comes first.
  const design: Design = body === 'box' ? look.design : 'own', one = isSingle(design), said = [other && (b.received ? t('from_who', { name: other }) : w.by(other)), photoCountLabel(language, photos.length)].filter(Boolean).join(', '), cover = book.coverImage ?? photos[0]?.url ?? photos[0]?.thumb, small = photos.map((p) => p.thumb ?? p.url).filter((x): x is string => !!x);
  return (
    <main className="ln bk" data-body={body} data-no-translate="">
      <section className="bk-room" data-room={design}>
        <i className="bk-table" aria-hidden="true" />
        <div className="ln-in">
          <div className="bk-stage">
            {design !== 'own' ? (
              <>{one ? <button type="button" className="vol-print" aria-label={dw.open(name)} onClick={() => setReading(0)}><Print design={design} src={cover} caption={name} eager>{w.locked}</Print></button> : <Volume design={design} book={book} line={said} words={w.openBook} onOpen={() => setReading(0)} />}
                <p className="bk-hint"><button type="button" className="ln-btn ln-btn-pink" onClick={() => setReading(0)}>{design === 'instant' ? dw.prints : one ? dw.wall : w.openBook}</button></p></>
            ) : body !== 'bench' ? (
              <>
                <Box key={pull} book={book} open={open} tied={body === 'tied' ? t('act_pay', { price: formatPrice(book.extraPhotosAmount ?? 0, code), n: book.extraPhotosCount ?? 0 }) : undefined}
                  onLid={() => (body === 'tied' ? setPull(pull + 1) : setOpen(!open))} onBook={() => setReading(0)} lidWords={open ? w.shutBox(name) : w.openBox(name)} bookWords={w.openBook}
                  note={<><em>{name}</em>{book.description && <span>{book.description}</span>}{other && <small>{w.by(other)}</small>}</>} />
                <p className="bk-hint" data-pull={pull > 0 || undefined}>{body === 'tied' ? w.tied : open ? <button type="button" className="ln-btn ln-btn-pink" onClick={() => setReading(0)}>{w.openBook}</button> : w.hint}</p>
              </>
            ) : (
              <div className="mat" aria-hidden="true">
                {photos.slice(0, 7).map((p, i) => {
                  const src = p.thumb ?? p.url;
                  // eslint-disable-next-line @next/next/no-img-element
                  return <span key={p.id} className="mat-print" style={{ '--i': i } as CSSProperties}>{src && <img src={src} alt="" />}</span>;
                })}
                <i className="mat-rule" /><i className="mat-board" />
              </div>
            )}
          </div>
          <article className="bk-say">
            <Link href={back} className="ln-text"><Sign name="left" size={18} />{w.back}</Link>
            <p className="bk-state" data-tone={info.tone}>{state}</p>
            <h1>{name}</h1>
            <p className="bk-sub">{said}</p>{body === 'box' && photos.length > 0 && <button type="button" className="ln-text" onClick={() => setPicking(true)}><Sign name="pen" size={18} />{dw.change}</button>}
            {b.done && <p className="bk-done" role="status"><Sign name="check" size={22} />{b.done === 'accept' ? w.thanks : w.sent}</p>}
            {book.status === 'COMPLETED' && !b.done && <p>{book.closedByPhotographer ? t('w_closed') : t('w_done')}</p>}
            {wait && !b.done && <p>{wait}</p>}
            {body === 'bench' && b.action === 'wait' && <p className="ln-fine">{w.benchSay}</p>}
            {book.changeRequestNote && (book.status === 'SENT_TO_PHOTOGRAPHER' || book.status === 'PHOTOGRAPHER_EDITING') && <blockquote>{book.changeRequestNote}</blockquote>}

            {b.action === 'send' && <><p>{t('act_send_body')}</p><div className="ln-acts"><button type="button" className="ln-btn ln-btn-pink" disabled={b.busy} onClick={() => b.setAsk('send')}>{t('act_send')}</button><button type="button" className="ln-text bk-bad" onClick={() => b.setAsk('delete')}>{t('act_delete')}</button></div></>}
            {b.action === 'pay' && <><p>{t('act_pay_body')}</p>{book.paymentDeclarationId && <div className="ln-acts"><Link className="ln-btn ln-btn-pink" href={payAt}>{t('act_pay', { price: formatPrice(book.extraPhotosAmount ?? 0, code), n: book.extraPhotosCount ?? 0 })}</Link></div>}</>}
            {b.action === 'review' && <><p>{t('review_body')} {isEvent ? t('accept_event') : t('accept_plain')}</p><div className="ln-acts"><button type="button" className="ln-btn ln-btn-pink" disabled={b.busy} onClick={() => b.setAsk('accept')}>{t('act_accept')}</button><button type="button" className="ln-btn ln-btn-line" onClick={() => setNote('')}>{t('act_changes')}</button></div></>}
            {(b.action === 'edit' || b.action === 'resubmit') && <><p>{w.benchGot}</p><div className="ln-acts"><button type="button" className="ln-btn ln-btn-pink" disabled={b.busy || !photos.length} onClick={() => b.setAsk('resubmit')}>{t('act_resubmit')}</button>{b.changed && <button type="button" className="ln-btn ln-btn-line" disabled={b.busy} onClick={() => void b.save()}>{t('act_save')}</button>}<button type="button" className="ln-text bk-bad" onClick={() => b.setAsk('close')}>{t('act_close')}</button></div>{b.changed && <p className="ln-fine" role="status">{w.unsaved}</p>}</>}
            {b.error && <p className="wrong" role="alert">{b.error}</p>}
          </article>
        </div>
      </section>

      <div className="ln-in">
        <section aria-labelledby="bk-way"><h2 id="bk-way" className="bk-h">{w.journey}</h2>
          <ol className="stamps">{timelineOf(book).map((s, i) => <li key={s.key} data-state={s.state} aria-current={s.state === 'current' ? 'step' : undefined} style={{ '--i': i } as CSSProperties}><span><b>{t(s.key)}</b><small>{day(s.date)}</small></span></li>)}</ol>
        </section>

        <section aria-labelledby="bk-photos"><h2 id="bk-photos" className="bk-h"><Pen text={w.photos} brand={false} /></h2>{b.canEdit && <p className="ln-fine">{w.order}</p>}
          {!photos.length ? <p className="ln-blank">{t('no_photos')}</p> : (
            <ul className={design === 'own' ? 'prints' : 'prints ds'} data-edit={b.canEdit || undefined} data-design={design}>
              {photos.map((p, i) => {
                const src = p.thumb ?? p.url;
                return (
                  <li key={p.id} data-held={held === i || undefined} draggable={b.canEdit} onDragStart={() => setHeld(i)} onDragOver={(e) => { if (b.canEdit) e.preventDefault(); }} onDrop={drop(i)} onDragEnd={() => setHeld(null)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <button type="button" onClick={() => setSeen(i)} aria-label={`${w.look} ${i + 1}${p.caption ? `, ${p.caption}` : ''}`}>{design !== 'own' ? <Print design={design} src={src} caption={p.caption}><Sign name="lock" size={24} />{w.locked}</Print> : src ? <img src={src} alt="" loading="lazy" draggable={false} /> : <span><Sign name="lock" size={24} />{w.locked}</span>}{!p.original && <i>{t('watermarked')}</i>}</button>
                    {b.canEdit && <div><button type="button" disabled={i === 0} aria-label={`${w.earlier}, ${i + 1}`} onClick={() => b.place(i, i - 1)}><Sign name="left" size={18} /></button><b>{i + 1}</b><button type="button" disabled={i === photos.length - 1} aria-label={`${w.later}, ${i + 1}`} onClick={() => b.place(i, i + 1)}><Sign name="right" size={18} /></button></div>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="bk-facts"><h2 id="bk-facts" className="bk-h">{w.facts}</h2>
          <dl className="bk-facts">
            <div><dt>{w.layout}</dt><dd>{isDesign(book.layout) && book.layout !== 'own' ? dw.names[book.layout][0] : t(book.layout === 'gallery-wall' ? 'layout_wall' : 'layout_grid')}</dd></div><div><dt>{t('photos')}</dt><dd>{photos.length}</dd></div>
            {sourcesOf(book).length > 0 && <div><dt>{w.from}</dt><dd>{sourcesOf(book).map((s) => t(`src_${s}` as CopyKey)).join(', ')}</dd></div>}
            {isEvent && book.freePhotosLimit != null && <div><dt>{w.free}</dt><dd>{book.freePhotosLimit}</dd></div>}{isEvent && <div><dt>{w.extra}</dt><dd>{book.extraPhotosCount ?? 0}</dd></div>}
            {isEvent && book.pricePerExtraPhoto != null && <div><dt>{w.price}</dt><dd><Sum amount={book.pricePerExtraPhoto} from={code} /></dd></div>}
          </dl>
        </section>
      </div>

      {reading !== null && (one ? <Hang design={design} shots={photos.map((p) => ({ id: p.id, src: p.url, small: p.thumb, caption: p.caption }))} start={reading} name={name} locked={w.locked} onClose={() => setReading(null)} /> : <Reader book={{ ...book, layout: design === 'own' ? book.layout : design, photos }} design={design} line={said} start={reading} onClose={() => setReading(null)} />)}
      {picking && <Picker kind="book" design={look.design} photos={small.slice(0, 4)} forAll={!b.received} busy={look.busy} failed={look.failed} onChoose={(d) => void look.choose(d)} onClose={() => setPicking(false)} />}
      {note !== null && (
        <Dialog labelledBy="bk-note" onClose={() => setNote(null)} busy={b.busy} closeLabel={t('cancel')}><h2 id="bk-note">{t('changes_title')}</h2>
          <form onSubmit={async (e) => { e.preventDefault(); if (note.trim() && await b.sendNote(note)) setNote(null); }}><textarea className="bk-note" rows={5} maxLength={1000} aria-labelledby="bk-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('changes_placeholder')} />{b.error && <p className="wrong" role="alert">{b.error}</p>}
            <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" onClick={() => setNote(null)}>{t('cancel')}</button><button type="submit" className="ln-btn ln-btn-pink" disabled={!note.trim() || b.busy}>{t('changes_send')}</button></div></form></Dialog>
      )}
      {b.ask && <Dialog labelledBy="bk-ask" onClose={() => b.setAsk(null)} busy={b.busy} closeLabel={t('cancel')}><h2 id="bk-ask">{ASK[b.ask][0]}</h2><p>{ASK[b.ask][1]}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={b.busy} onClick={() => b.setAsk(null)}>{t('cancel')}</button><button type="button" className={`ln-btn ${b.ask === 'delete' || b.ask === 'close' ? 'ln-btn-red' : 'ln-btn-pink'}`} disabled={b.busy} onClick={() => void b.confirmed(b.ask!, leave)}>{ASK[b.ask][2]}</button></div></Dialog>}
      {seen !== null && photos[seen] && (
        <Dialog labelledBy="bk-seen" onClose={() => setSeen(null)} closeLabel={w.done} wide><h2 id="bk-seen" className="ln-hear">{w.look} {seen + 1}</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <figure className="bk-seen">{photos[seen].url || photos[seen].thumb ? <img src={photos[seen].url ?? photos[seen].thumb} alt={photos[seen].caption ?? ''} /> : <span><Sign name="lock" size={34} />{w.locked}</span>}<figcaption>{photos[seen].caption}{!photos[seen].original && <> {t('watermarked')}</>}</figcaption></figure>
          <div className="bk-turn"><button type="button" className="ln-btn ln-btn-2 ln-btn-line" disabled={seen === 0} onClick={() => setSeen(seen - 1)} aria-label={w.previous}><Sign name="left" /></button><span>{seen + 1} / {photos.length}</span><button type="button" className="ln-btn ln-btn-2 ln-btn-line" disabled={seen === photos.length - 1} onClick={() => setSeen(seen + 1)} aria-label={w.following}><Sign name="right" /></button></div></Dialog>
      )}
    </main>
  );
}
