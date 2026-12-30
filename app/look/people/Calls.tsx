'use client';
/** Clients who look for a photographer, as the invitations they are. Which ones arrive, the clock of the server and both answers are those of useOpportunities. */
import Link from 'next/link';
import { useId, type CSSProperties } from 'react';
import { fmtDay } from '@/app/components/glass/format';
import { EventStartClock, useCountdown } from '@/app/components/hybrid/hybridUi';
import { STATUS_LABEL } from '@/app/components/hybrid/PhotographerOpportunitiesView';
import { DECLINE_REASONS, useOpportunities } from '@/app/components/hybrid/useOpportunities';
import { useLanguage } from '@/app/context/LanguageContext';
import { budgetLabel, hhmm, type OpportunityFilter, type PhotographerOpportunity } from '@/app/lib/hybridBooking';
import { Choice, Nothing, Sure, Top } from '../kit';
import { Missing, Shape, named } from '../parts';
import { usePeopleWords } from './words';
import './people.css';

function Call({ o, here, busy, yes, no }: { o: PhotographerOpportunity; here: boolean; busy: boolean; yes: () => void; no: () => void }) {
  const w = usePeopleWords(), c = w.calls, { t, language } = useLanguage(), open = o.status === 'INVITED', left = useCountdown(o.responseDeadlineAt), over = !!left?.done, d = new Date(`${o.eventDate?.slice(0, 10)}T12:00`), day = Number.isNaN(+d) ? null : d, sum = budgetLabel(o.minBudget, o.maxBudget), name = named(o.eventTitle);
  const all = o.invitedAt && o.responseDeadlineAt ? Date.parse(o.responseDeadlineAt) - Date.parse(o.invitedAt) : 0, part = left && all > 0 ? Math.min(1, left.ms / all) : 1, minutes = left ? left.days * 1440 + left.hours * 60 + left.minutes : 0;
  const clock = !left ? '' : minutes >= 1440 ? `${left.days}d ${left.hours}h` : minutes >= 60 ? `${left.hours}h ${left.minutes}m` : `${left.minutes}m ${String(Math.floor(left.ms / 1000) % 60).padStart(2, '0')}s`;
  return (
    <li className="call" id={`opp-${o.opportunityId}`} data-open={open || undefined} data-here={here || undefined} aria-label={name}>
      <time dateTime={o.eventDate}>{day && <><small>{day.toLocaleDateString(language, { weekday: 'long' })}</small><b>{day.getDate()}</b><small>{day.toLocaleDateString(language, { month: 'long' })}</small></>}</time>
      <div className="call-say"><h2>{name}</h2><p>{[o.eventType && t(o.eventType), `${hhmm(o.startTime)}${o.endTime ? ` ${language === 'en' ? 'to' : language === 'fr' ? 'à' : 'a'} ${hhmm(o.endTime)}` : ''}`, o.durationLabel].filter(Boolean).join(', ')}</p><p>{[o.city || o.venue ? named(o.city || o.venue) : c.place, o.distanceLabel].filter(Boolean).join(', ')}</p>{sum && <p>{c.budget} <b>{sum}</b></p>}
        {o.instructions && <q>{o.instructions}</q>}{o.matchReasons.length > 0 && <p className="call-why"><b>{c.why}</b> {o.matchReasons.map((r) => t(r)).join('. ')}</p>}</div>
      <div className="call-do">{open ? <>{left && <div className="call-left" data-late={left.ms < 300000 || undefined}><span className="stub-ring" style={{ '--p': over ? 0 : part } as CSSProperties} aria-hidden="true" /><p role="timer">{over ? c.over : <><b>{clock}</b> {c.left}</>}</p></div>}
        <button type="button" className="ln-btn ln-btn-pink" disabled={busy || over} onClick={yes}>{busy ? c.sending : c.yes}</button><button type="button" className="ln-btn ln-btn-line" disabled={busy || over} onClick={no}>{c.no}</button></>
        : <><p className="kt-state" data-tone={o.status === 'SELECTED' ? 'good' : o.status === 'APPROVED' ? 'blue' : undefined}>{c.states[o.status] ?? t(STATUS_LABEL[o.status]?.text ?? o.status)}</p>{o.status === 'SELECTED' && <>{o.eventStartAt && <p data-translate="">{<EventStartClock startAt={o.eventStartAt} />}</p>}<Link className="ln-btn ln-btn-navy" href="/user/photographer/events">{c.open}</Link></>}{o.status !== 'SELECTED' && <p>{fmtDay(o.eventDate, language)}</p>}</>}</div>
    </li>
  );
}

const TABS: OpportunityFilter[] = ['PENDING_RESPONSE', 'APPROVED', 'ALL'];
export default function Calls({ focus }: { focus?: string | null }) {
  const w = usePeopleWords(), c = w.calls, { t } = useLanguage(), s = useOpportunities(focus), id = useId();
  return (
    <main className="ln kt" data-no-translate=""><div className="ln-in"><Top title={c.title} line={c.line} />
      <div className="kt-tools"><Choice<OpportunityFilter> value={s.tab} onChange={s.setTab} label={c.which} options={TABS.map((k) => [k, c.tabs[k], s.tab === k && !s.loading && s.items.length ? s.items.length : undefined])} /></div>
      {s.notice && <p className={s.notice.tone === 'error' ? 'wrong' : 'kt-good'} role="status">{t(s.notice.text)}</p>}
      {s.error ? <Missing say={c.missing} again={w.again} onAgain={() => void s.load(s.tab)} /> : s.loading && !s.items.length ? <div role="status" className="ib-wait"><Shape h={210} /><Shape h={210} /></div>
        : !s.items.length ? <Nothing title={c.none[s.tab]} line={s.tab === 'PENDING_RESPONSE' ? c.noneLine : undefined}>{s.tab === 'PENDING_RESPONSE' && <Link className="ln-btn ln-btn-line" href="/user/photographer/profile#matching">{c.better}</Link>}</Nothing>
          : <ul className="calls">{s.items.map((o) => <Call key={o.opportunityId} o={o} here={focus === o.opportunityId} busy={s.busyId === o.opportunityId} yes={() => void s.approve(o)} no={() => s.startDecline(o)} />)}</ul>}
      {s.declining && <Sure title={c.passTitle(named(s.declining.eventTitle))} line={c.passLine} yes={s.busyId === s.declining.opportunityId ? c.sending : c.pass} busy={s.busyId === s.declining.opportunityId} onNo={() => s.setDeclining(null)} onYes={() => void s.confirmDecline()}><fieldset className="wd-pick"><legend className="ln-hear">{c.reason}</legend>{DECLINE_REASONS.map((r) => <label key={r}><input type="radio" name={id} checked={s.reason === r} onChange={() => s.setReason(r)} /><span><b>{t(r)}</b></span></label>)}</fieldset></Sure>}
    </div></main>
  );
}
