'use client';
/** On the page of an event: cancelling it, saying that something went wrong, and what became of either. The server decides what goes back; here it is said before anybody presses. */
import { useId, useState } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';
import { useAsk } from '../ask';
import Dialog from '../Dialog';
import { Pen, Sign, priced } from '../parts';
import { useCaseWords } from './caseWords';
import './deal.css';

export type Offer = { possible: boolean; why: string | null; percent: number; rule: string; paid: number; back: number; currency: string | null };
export type Case = { id: string; number: string; kind: 'CANCEL' | 'COMPLAINT'; status: 'OPEN' | 'DECIDED' | 'CLOSED' | 'WITHDRAWN'; openedBy: string; note?: string | null; answer?: string | null; answerDue?: string | null; canAnswer: boolean; canWithdraw: boolean; percent?: number | null; decision?: string | null };
export type Look = { on: boolean; party: 'CLIENT' | 'PHOTOGRAPHER'; cancel: Offer; canComplain: boolean; cases: Case[] };

export const useCases = (eventId: string | null) => useAsk<Look>(eventId ? `/api/remote/booking-cases/event/${eventId}` : null);

/** {@code null}: the answer got lost, so nobody may say that nothing happened. */
async function send(path: string, body: unknown): Promise<{ ok: boolean; say?: string } | null> {
  try {
    const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/booking-cases/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), b = await res.json().catch(() => null);
    if (res.ok && b?.action === 1) return { ok: true };
    return !b || res.status >= 500 ? null : { ok: false, say: b.message };
  } catch { return null; }
}

/** {@code done}: something has changed, so the whole page is asked again. */
export default function Cases({ look, eventId, open, onOpen, done }: { look: Look | null; eventId: string; open: 'cancel' | 'complain' | null; onOpen: (w: 'cancel' | 'complain' | null) => void; done: () => void }) {
  if (!look?.on) return null;
  const close = () => onOpen(null);
  return (
    <>
      {look.cases.filter((c) => c.status !== 'WITHDRAWN').slice(0, 1).map((c) => <One key={c.id} c={c} party={look.party} done={done} />)}
      {open === 'cancel' && <Cancel o={look.cancel} party={look.party} eventId={eventId} onClose={close} done={done} />}
      {open === 'complain' && <Complain eventId={eventId} onClose={close} done={done} />}
    </>
  );
}

function useSending(done: () => void) {
  const w = useCaseWords(), [busy, setBusy] = useState(false), [bad, setBad] = useState<string | null>(null);
  const go = async (path: string, body: unknown, then?: () => void) => { if (busy) return; setBusy(true); setBad(null); const r = await send(path, body); setBusy(false); if (r?.ok) { then?.(); done(); } else setBad(r ? r.say || w.bad : w.unsure); };
  return { busy, bad, setBad, go };
}

function Cancel({ o, party, eventId, onClose, done }: { o: Offer; party: string; eventId: string; onClose: () => void; done: () => void }) {
  const w = useCaseWords(), id = useId(), { language } = useLanguage(), s = useSending(done), [reason, setReason] = useState(''), [note, setNote] = useState(''), sum = priced(o.back, o.currency, language);
  const line = o.paid <= 0 ? w.free : party === 'PHOTOGRAPHER' ? w.photographer(sum) : o.percent >= 100 ? w.all(sum) : o.percent > 0 ? w.half(sum) : w.nothing;
  return (
    <Dialog labelledBy={id} onClose={onClose} busy={s.busy} closeLabel={w.close}><h2 id={id}><Pen text={w.title} brand={false} /></h2>
      <p className="cs-back"><b>{line}</b></p><p>{w.after}</p>
      <label className="fld">{w.why}<select value={reason} onChange={(e) => setReason(e.target.value)}><option value="" />{Object.entries(w.reasons).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      <label className="fld">{w.say}<textarea rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {s.bad && <p className="wrong" role="alert">{s.bad}</p>}
      <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={s.busy} onClick={onClose}>{w.keep}</button><button type="button" className="ln-btn ln-btn-red" disabled={s.busy} onClick={() => void s.go(`event/${eventId}/cancel`, { reason: reason || 'OTHER', note, percent: o.percent }, onClose)}>{s.busy ? w.busy : w.yes}</button></div>
    </Dialog>
  );
}

function Complain({ eventId, onClose, done }: { eventId: string; onClose: () => void; done: () => void }) {
  const w = useCaseWords(), id = useId(), s = useSending(done), [reason, setReason] = useState('OTHER'), [note, setNote] = useState('');
  return (
    <Dialog labelledBy={id} onClose={onClose} busy={s.busy} closeLabel={w.close}><h2 id={id}><Pen text={w.wrong} brand={false} /></h2><p>{w.wrongLine}</p>
      <label className="fld">{w.what}<select value={reason} onChange={(e) => setReason(e.target.value)}>{Object.entries(w.about).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      <label className="fld">{w.tell}<textarea rows={5} maxLength={2000} value={note} aria-describedby={`${id}h`} onChange={(e) => { setNote(e.target.value); s.setBad(null); }} /></label><p id={`${id}h`} className="ln-fine">{w.tellHint}</p>
      {s.bad && <p className="wrong" role="alert">{s.bad}</p>}
      <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={s.busy} onClick={onClose}>{w.close}</button><button type="button" className="ln-btn ln-btn-pink" disabled={s.busy} onClick={() => (note.trim().length < 20 ? s.setBad(w.short) : void s.go(`event/${eventId}/complaint`, { reason, note }, onClose))}>{s.busy ? w.busy : w.send}</button></div>
    </Dialog>
  );
}

function One({ c, party, done }: { c: Case; party: string; done: () => void }) {
  const w = useCaseWords(), { language } = useLanguage(), s = useSending(done), [text, setText] = useState(''), mine = c.openedBy === party, day = c.answerDue ? new Date(c.answerDue).toLocaleDateString(language, { day: 'numeric', month: 'long' }) : '';
  const line = c.status === 'DECIDED' ? `${w.back(c.percent ?? 0)} ${w.coming}` : c.status === 'CLOSED' ? `${w.back(c.percent ?? 0)} ${w.settled}` : c.canAnswer ? w.yourTurn(day) : c.answer ? w.answered : w.waits(day);
  return (
    <section className="dl-note cs" data-tone={c.status === 'CLOSED' ? 'good' : 'wait'} aria-labelledby="cs-t"><Sign name={c.status === 'CLOSED' ? 'check' : 'clock'} size={30} />
      <div><h2 id="cs-t" className="kt-h"><Pen text={w.case[c.kind]} brand={false} /></h2><p>{line}</p><p className="ln-fine">{w.number(c.number)}</p>
        {c.kind === 'COMPLAINT' && c.note && <blockquote><b>{mine ? w.youSay : w.theySay}</b>{c.note}</blockquote>}{c.answer && <blockquote><b>{mine ? w.theySay : w.youSay}</b>{c.answer}</blockquote>}{c.decision && <blockquote><b>{w.decision}</b>{c.decision}</blockquote>}
        {c.canAnswer && <><label className="fld">{w.answer}<textarea rows={3} maxLength={2000} value={text} onChange={(e) => { setText(e.target.value); s.setBad(null); }} /></label><button type="button" className="ln-btn ln-btn-pink" disabled={s.busy} onClick={() => (text.trim().length < 5 ? s.setBad(w.short) : void s.go(`${c.id}/answer`, { text }))}>{s.busy ? w.busy : w.send}</button></>}
        {c.canWithdraw && <button type="button" className="ln-text" disabled={s.busy} onClick={() => void s.go(`${c.id}/withdraw`, {})}>{w.withdraw}</button>}
        {s.bad && <p className="wrong" role="alert">{s.bad}</p>}</div>
    </section>
  );
}
