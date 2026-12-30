'use client';
/** What only a photographer's home has: the week as a strip of film, and the ways to grow. The older parts for growing are taken as they are. */
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { MatchingProfileHomeCard } from '@/app/components/hybrid/MatchingProfile';
import GrowCard from '@/app/components/referral/GrowCard';
import MilestoneCongrats from '@/app/components/referral/MilestoneCongrats';
import ReferredChecklistCard from '@/app/components/referral/ReferredChecklistCard';
import ShareMenu from '@/app/components/referral/ShareMenu';
import { useReferralStats } from '@/app/components/referral/useReferralStats';
import { useLanguage } from '@/app/context/LanguageContext';
import { usePermissions } from '@/app/lib/usePermissions';
import { useDashboardAuth } from '@/app/providers/AuthProvider';
import { useWorkspace } from '@/app/providers/WorkspaceProvider';
import { normalizeImageUrl } from '@/lib/api';
import { useFrame } from '../Frame';
import { Sign, named } from '../parts';
import { dayOf, isOver, isPending, pictureOf, type EventRow } from './waiting';
import { useHomeWords } from './words';

export default function StudioParts({ part, events, today }: { part: 'week' | 'grow'; events: EventRow[]; today: string }) {
  return part === 'week' ? <Week events={events} today={today} /> : <Grow />;
}

/**
 * Seven days on a strip of film. A day with a shoot is exposed: its picture is on it. A free day is clear and closes at a press, which is
 * the same list of closed days clients see when they book. A closed day is black, with a line through it.
 */
function Week({ events, today }: { events: EventRow[]; today: string }) {
  const w = useHomeWords(), k = w.week, { language } = useLanguage(), { top } = useFrame(), { isShared } = useWorkspace(), [ahead, setAhead] = useState(0), { fetchBlockedDates, blockedDates, availSavingDate, toggleBlockedDate } = top;
  useEffect(() => { if (!isShared) void fetchBlockedDates(); }, [fetchBlockedDates, isShared]);
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => { const d = new Date(`${today}T12:00`); d.setDate(d.getDate() + ahead * 7 + i); return d; }), [today, ahead]);
  return (
    <section id="days" aria-labelledby="hm-week">
      <header className="hm-head"><h2 id="hm-week"><span className="hm-pen">{k.title.split('{')[0]}<em className="ln-ink">{k.title.split('{')[1]?.replace('}', '')}</em></span></h2>
        <span className="hm-turn"><button type="button" onClick={() => setAhead(ahead - 1)} disabled={ahead === 0} aria-label={k.before}><Sign name="left" /></button><button type="button" onClick={() => setAhead(ahead + 1)} disabled={ahead > 24} aria-label={k.after}><Sign name="right" /></button></span></header>
      <ol className="film" key={ahead}>
        {days.map((d) => {
          const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, on = events.filter((e) => dayOf(e) === iso && !isOver(e)), first = on[0], shut = blockedDates.has(iso), picture = first && normalizeImageUrl(pictureOf(first));
          const name = d.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' }), head = <span className="film-day"><b>{d.getDate()}</b>{iso === today ? w.next.today : d.toLocaleDateString(language, { weekday: 'short' })}</span>;
          return (
            <li key={iso} data-kind={first ? 'shoot' : shut ? 'shut' : 'free'} data-pending={first && isPending(first) ? '' : undefined}>
              {first ? (
                <Link href={on.length > 1 ? '/user/photographer/events' : `/user/photographer/events/${first.id}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {picture && <img src={picture} alt="" loading="lazy" />}{head}<span className="film-say"><b>{named(first.title)}</b>{(first.startTime ?? '').slice(0, 5)}{on.length > 1 ? `, ${w.more(on.length - 1)}` : ''}</span>
                </Link>
              ) : <button type="button" disabled={isShared || availSavingDate === iso} aria-pressed={shut} aria-label={shut ? k.reopen(name) : k.close(name)} onClick={() => void toggleBlockedDate(iso)}>{head}<span className="film-say">{shut ? k.off : k.free}</span></button>}
            </li>
          );
        })}
      </ol>
      {!isShared && <p className="ln-fine">{k.line}</p>}
    </section>
  );
}

function Grow() {
  const { t } = useLanguage(), { user } = useDashboardAuth(), { isShared } = useWorkspace(), { hasPermission } = usePermissions(), [referral, again] = useReferralStats(!isShared);
  if (isShared) return null;
  // The conditions of the older home, word for word: asked only when the profile is complete, never of a team member.
  const ask = !!user && ['PHOTOGRAPHER', 'VIDEOGRAPHER'].includes((user.customerType || '').toUpperCase()) && user.isTeamMember !== true && (typeof user.completionPercentage !== 'number' || user.completionPercentage >= 100);
  return (
    <div className="hm-grow">
      <ShareMenu canCreateAlbum={hasPermission('events.create')} referral={referral} />
      <GrowCard state={referral} onRetry={again} />
      {referral.status === 'ready' && <ReferredChecklistCard mine={referral.data.myReferral} />}
      <MilestoneCongrats stats={referral.status === 'ready' ? referral.data : null} />
      {ask && <MatchingProfileHomeCard t={t} />}
    </div>
  );
}
