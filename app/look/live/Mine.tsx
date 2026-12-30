'use client';
/** Events somebody hosts and streams themselves, as the tickets they are. Status, going live, hiding and wishes follow useHostedRow. */
import type { ReactNode } from 'react';
import type { HostedRowDeps } from '@/app/components/glass/pages/GlassHostedEvents';
import { openHostWishes } from '@/app/components/live/hostWishesStore';
import { sayFor } from '@/lib/wishes/naming';
import { useHostedRow } from '@/app/components/useHostedRow';
import { useLanguage } from '@/app/context/LanguageContext';
import type { HostedBucket, HostedEvent, HostingEligibility } from '@/lib/hosting/hostedEvents';
import { Choice, Dots, Nothing, Sure, Top } from '../kit';
import { Missing, Shape, named } from '../parts';
import { useLiveWords } from './words';
import './live.css';

const at = (ymd?: string) => new Date(`${(ymd ?? '').slice(0, 10)}T12:00`);

function Ticket({ event: e, deps }: { event: HostedEvent; deps: HostedRowDeps }) {
  const w = useLiveWords(), m = w.mine, { t, language } = useLanguage(), name = named(e.title), d = at(e.eventDate), day = Number.isNaN(+d) ? null : d;
  const r = useHostedRow(e, deps.now, { onChanged: deps.onChanged, setPublished: (p) => deps.setPublished(e.id, p), loadImpact: () => deps.loadImpact(e.id), setInvites: (a) => deps.setInvites(e.id, a) }), live = r.status === 'LIVE';
  const hour = e.startTime?.slice(0, 5);
  return (
    <li className="tkt" data-live={live || undefined} data-over={r.status === 'ENDED' || undefined}>
      <time dateTime={e.eventDate}>{day && <><small>{day.toLocaleDateString(language, { month: 'short' })}</small><b>{day.getDate()}</b><small>{day.toLocaleDateString(language, { weekday: 'short' })}</small></>}</time>
      <div><h2>{name}</h2><p>{[hour, e.streamFee ? w.paid : w.free].filter(Boolean).join(', ')}</p>
        <p className="tkt-now">{live ? <span className="on-air">{m.onAir}</span> : r.status === 'ENDED' ? <span className="kt-state">{m.over}</span> : r.soon ? <span className="kt-state" data-tone="new">{m.soon}</span> : null}{!e.published && <span className="kt-state" data-tone="wait">{m.hidden}</span>}</p>{r.error && !r.confirm && <p className="wrong" role="alert">{t(r.error)}</p>}</div>
      <div className="ln-acts">{r.canGoLive && <button type="button" className={`ln-btn ${live || r.soon ? 'ln-btn-pink' : 'ln-btn-navy'}`} aria-label={live ? m.backFor(name) : m.goFor(name)} onClick={() => deps.onLive(e)}>{live ? m.back : m.go}</button>}
        <Dots label={m.more(name)} deeds={[{ word: sayFor(e)(m.wishes), go: () => openHostWishes({ eventId: e.id, title: e.title, category: e.category }) }, { word: sayFor(e)(r.invites ? m.wishesOn : m.wishesOff), off: r.busy, go: () => void r.toggleInvites() }, r.action.kind === 'unpublish' && { word: m.hide, go: r.askUnpublish }, r.action.kind === 'republish' && { word: r.busy ? m.showing : m.show, off: r.busy, go: () => void r.run(true) }, r.action.kind === 'blocked' && { word: m.stopFirst, off: true }]} /></div>
      {r.confirm && <Sure title={m.sure} line={<>{m.sureLine} {r.warning && <b>{t(r.warning)}</b>}</>} yes={r.busy ? m.hiding : m.yes} busy={r.busy} error={r.error && t(r.error)} onYes={() => void r.run(false)} onNo={() => r.setConfirm(false)} />}
    </li>
  );
}

export default function Mine({ elig, eligError, onRetryElig, events, listError, onRetryEvents, tab, setTab, shown, onHost, deps, modals, counts }: {
  elig: HostingEligibility | null; eligError: string | null; onRetryElig: () => void; events: HostedEvent[] | null; listError: string | null; onRetryEvents: () => void; tab: HostedBucket; setTab: (t: HostedBucket) => void; shown: HostedEvent[]; onHost: () => void; deps: HostedRowDeps; modals: ReactNode; counts: Record<HostedBucket, number>;
}) {
  const w = useLiveWords(), m = w.mine, { t } = useLanguage(), make = <button type="button" className="ln-btn ln-btn-pink" onClick={onHost}>{m.make}</button>;
  return (
    <>
      <main className="ln kt" data-no-translate=""><div className="ln-in">
        {eligError ? <><Top title={m.title} /><Missing say={t(eligError)} again={w.again} onAgain={onRetryElig} /></>
          : !elig ? <><Top title={m.title} line={m.line} /><div role="status" style={{ display: 'grid', gap: 14, marginTop: 30 }}><Shape h={118} /><Shape h={118} /></div></>
            : !elig.canHostFree ? <Nothing title={m.noHost} line={elig.reason === 'ROLE_CANNOT_HOST' || elig.reason === 'NOT_A_PHOTOGRAPHER' ? m.noHostRole : m.noHostYet} />
              : <><Top title={m.title} line={m.line}>{make}</Top><div className="kt-tools"><Choice<HostedBucket> value={tab} onChange={setTab} label={m.which} options={(['upcoming', 'live', 'ended'] as const).map((k) => [k, m.tabs[k], events && counts[k] ? counts[k] : undefined])} /></div>
                {listError && !events ? <Missing say={m.missing} again={w.again} onAgain={onRetryEvents} /> : !events ? <div role="status"><Shape h={118} /></div>
                  : !shown.length ? <Nothing title={m.empty[tab]} line={m.emptyLine[tab]}>{tab !== 'ended' && make}</Nothing>
                    : <ul className="tkts">{shown.map((e) => <Ticket key={e.id} event={e} deps={deps} />)}</ul>}</>}
      </div></main>
      {modals}
    </>
  );
}
