'use client';
/** The contract on the table: the paper, what it says in short, and the two lines to sign on. */
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { useAsk } from '../ask';
import { Choice, Nothing, Top } from '../kit';
import { Missing, Pen, Shape, Sign, named } from '../parts';
import type { Role } from '../rooms';
import { isDeal, isFullName, pieces, savePdf, savePortfolio, sign, type Deal, type Lang, type NoDeal, type Party } from './deal';
import { useDealWords } from './words';
import './deal.css';

const LANGS: [Lang, string][] = [['en', 'English'], ['fr', 'Français'], ['es', 'Español']];
const Strong = ({ text }: { text: string }) => <>{text.split(/(\*\*[^*]+\*\*)/).map((x, i) => (x.startsWith('**') ? <b key={i}>{x.slice(2, -2)}</b> : x))}</>;

function Paper({ text, lang }: { text: string; lang: Lang }) {
  return (
    <article className="dl-paper" lang={lang}>{pieces(text).map((p, i) => {
      if (p.kind === 'points') return <ul key={i}>{p.items.map((x, n) => <li key={n}><Strong text={x} /></li>)}</ul>;
      if (p.kind === 'table') return <table key={i}><thead><tr>{p.rows[0].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{p.rows.slice(1).map((r) => <tr key={r[0]}>{r.map((c, n) => <td key={n}><Strong text={c} /></td>)}</tr>)}</tbody></table>;
      return p.kind === 'title' ? <h2 key={i}>{p.text}</h2> : p.kind === 'part' ? <h3 key={i} className="dl-part">{p.text}</h3> : p.kind === 'clause' ? <h4 key={i}>{p.text}</h4> : <p key={i}><Strong text={p.text} /></p>;
    })}</article>
  );
}

type At = { role: Role; id: string; byEvent?: boolean };
/** Another contract starts afresh, so nothing of the one before stays on the table. */
export default function DealPage(at: At) { return <Desk key={at.id} {...at} />; }
function Desk({ role, id, byEvent = false }: At) {
  const w = useDealWords(), [answer, reload] = useAsk<Deal | NoDeal>(`/api/remote/contracts/${byEvent ? 'event/' : ''}${id}`), [mine, setMine] = useState<Deal | null>(null);
  const got = mine ?? (answer.state === 'here' ? answer.data : null), eventId = isDeal(got) ? got.eventId : byEvent ? id : null, home = eventId ? `/user/${role}/events/${eventId}` : `/user/${role}/events`;
  return (
    <main className="ln kt dl" data-no-translate=""><div className="ln-in">
      <Link href={home} className="ln-text dl-back"><Sign name="left" size={18} />{w.back}</Link>
      {isDeal(got) ? <Table deal={got} home={home} onSigned={setMine} onReload={() => { setMine(null); reload(); }} />
        : got ? <Nothing title={got.status === 'NONE' ? w.none : w.waiting} line={got.status === 'NONE' ? w.noneLine : w.waitingLine}><Link href={home} className="ln-btn ln-btn-navy">{w.event}</Link></Nothing>
          : answer.state === 'missing' ? <Missing say={<>{w.lost} {w.shut}</>} again={w.again} onAgain={reload} />
            : <div role="status" className="dl-two"><Shape h={900} r={6} /><Shape h={320} r={14} /></div>}
    </div></main>
  );
}

function Table({ deal: d, home, onSigned, onReload }: { deal: Deal; home: string; onSigned: (d: Deal) => void; onReload: () => void }) {
  const w = useDealWords(), { language } = useLanguage(), [lang, setLang] = useState<Lang>(language), [saving, setSaving] = useState(false), [bad, setBad] = useState(false), said = useRef<HTMLDivElement>(null), was = useRef(d.canSign);
  // Just signed: what happened now stands at the top, so the page goes there.
  useEffect(() => { if (was.current && !d.canSign) { said.current?.focus({ preventScroll: true }); said.current?.scrollIntoView({ block: 'center' }); } was.current = d.canSign; }, [d.canSign]);
  const save = async () => { setSaving(true); setBad(false); try { await savePdf(d, lang); } catch { setBad(true); } finally { setSaving(false); } };
  const hand = (p: Party) => d.signatures.find((s) => s.party === p), word = (p: Party) => (p === 'CLIENT' ? w.client : w.photographer), when = (s: string) => new Date(s).toLocaleString(language, { dateStyle: 'long', timeStyle: 'short' });
  const say = d.status === 'VOID' ? w.void : d.status === 'SIGNED' ? w.doneAll : !d.canSign ? (d.party === 'CLIENT' ? w.doneByClient : w.doneByPhoto) : null;
  return (
    <>
      <Top title={w.title} line={<>{named(d.eventTitle)}<br /><span className="ln-fine">{w.number(d.number)}</span></>}>
        <button type="button" className="ln-btn ln-btn-line" disabled={saving} onClick={() => void save()}>{saving ? w.saving : w.save}</button>
        {d.canSign && <a href="#sign" className="ln-btn ln-btn-pink dl-jump">{w.toSign}</a>}
      </Top>
      {bad && <p className="wrong" role="alert">{w.saveBad}</p>}
      {say && <div ref={said} tabIndex={-1} role="status" className="dl-say" data-tone={d.status === 'SIGNED' ? 'good' : 'wait'}><p>{say}</p>{d.status !== 'OPEN' && <Link href={home} className="ln-btn ln-btn-pink">{d.status === 'SIGNED' && d.party === 'CLIENT' ? w.pay : w.event}</Link>}</div>}
      <div className="dl-two">
        <section aria-label={w.title.replace(/[{}]/g, '')}>
          <div className="dl-lang"><span>{w.inLang}</span><Choice value={lang} onChange={setLang} label={w.inLang} options={LANGS} /></div>
          <Paper text={d.text[lang]} lang={lang} />
        </section>
        <div className="dl-side">
          <section aria-labelledby="dl-short"><h2 id="dl-short" className="kt-h">{w.short}</h2><ul className="dl-short">{w.points.map((p) => <li key={p}>{p}</li>)}</ul><p className="ln-fine">{w.shortLine}</p></section>
          <section aria-labelledby="dl-hands"><h2 id="dl-hands" className="kt-h"><Pen text={w.hands} brand={false} /></h2>
            {(['CLIENT', 'PHOTOGRAPHER'] as Party[]).map((p) => { const h = hand(p); return <div key={p} className="dl-line" data-done={!!h || undefined}><b aria-hidden="true">{h?.name}</b><p>{h ? h.name : w.notYet}<small>{word(p)}{p === d.party ? `, ${w.you}` : ''}{h ? `. ${w.signedOn(when(h.signedAt))}` : ''}</small></p></div>; })}
          </section>
          {d.party === 'CLIENT' && d.status !== 'VOID' && typeof d.portfolioOk === 'boolean' && <Showing deal={d} onChange={onSigned} />}
          {d.canSign && <Signing deal={d} lang={lang} onReload={onReload} onSigned={onSigned} />}
        </div>
      </div>
    </>
  );
}

/** The answer about the portfolio can be changed for as long as the contract is there. */
function Showing({ deal, onChange }: { deal: Deal; onChange: (d: Deal) => void }) {
  const w = useDealWords(), [busy, setBusy] = useState(false), [said, setSaid] = useState<string | null>(null);
  const set = async (ok: boolean) => { if (busy || ok === deal.portfolioOk) return; setBusy(true); setSaid(null); try { onChange(await savePortfolio(deal, ok)); setSaid(ok ? w.showOn : w.showOff); } catch { setSaid(w.showBad); } finally { setBusy(false); } };
  return (
    <section aria-labelledby="dl-show"><h2 id="dl-show" className="kt-h">{w.portfolio}</h2><p>{w.show}</p>
      <div style={{ marginTop: 10 }}><Choice value={deal.portfolioOk ? 'yes' : 'no'} onChange={(v) => void set(v === 'yes')} label={w.portfolio} options={[['yes', w.yes], ['no', w.no]]} /></div><p role="status" className="ln-fine" style={{ marginTop: 8 }}>{said}</p></section>
  );
}

function Signing({ deal, lang, onSigned, onReload }: { deal: Deal; lang: Lang; onSigned: (d: Deal) => void; onReload: () => void }) {
  const w = useDealWords(), client = deal.party === 'CLIENT', [name, setName] = useState(''), [ticks, setTicks] = useState([false, false, false]), [show, setShow] = useState<boolean | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState<{ say: string; unsure?: boolean } | null>(null);
  const go = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const miss = !isFullName(name) ? w.needName : ticks.includes(false) ? w.needTicks : client && show === null ? w.needShow : null;
    if (miss) { setBad({ say: miss }); return; }
    setBusy(true); setBad(null);
    const r = await sign(deal, name.trim(), lang, client ? show : null);
    setBusy(false);
    if (r.ok) onSigned(r.deal); else setBad(r.unsure ? { say: w.unsure, unsure: true } : { say: r.say || w.bad });
  };
  return (
    <section id="sign" aria-labelledby="dl-sign" className="dl-sign"><h2 id="dl-sign" className="kt-h"><Pen text={w.sign} brand={false} /></h2>
      <form onSubmit={(e) => void go(e)} onChange={() => { if (bad && !bad.unsure) setBad(null); }} noValidate>
        <div className="dl-pad" aria-hidden="true"><span>{name}</span></div>
        <label className="kt-field">{w.name}<input value={name} autoComplete="name" maxLength={160} aria-describedby="dl-hint" onChange={(e) => setName(e.target.value)} /></label><p id="dl-hint" className="ln-fine">{w.hint}</p>
        {[w.read, w.adult, w.electronic].map((x, i) => <label key={x} className="dl-tick"><input type="checkbox" checked={ticks[i]} onChange={(e) => setTicks(ticks.map((t, n) => (n === i ? e.target.checked : t)))} /><span>{x}</span></label>)}
        {client && <fieldset className="dl-show"><legend>{w.show}</legend>{([[true, w.yes], [false, w.no]] as [boolean, string][]).map(([v, t]) => <label key={t} className="dl-tick"><input type="radio" name="show" checked={show === v} onChange={() => setShow(v)} /><span>{t}</span></label>)}<p className="ln-fine">{w.showLine}</p></fieldset>}
        <p className="dl-next">{client ? w.nextClient : w.nextPhoto}</p>
        {bad && <p className="wrong" role="alert">{bad.say}{bad.unsure && <> <button type="button" className="ln-text" onClick={onReload}>{w.again}</button></>}</p>}
        <button type="submit" className="ln-btn ln-btn-pink" disabled={busy}>{busy ? w.going : w.go}</button>
      </form>
    </section>
  );
}
