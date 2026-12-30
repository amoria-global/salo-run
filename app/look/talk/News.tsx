'use client';
/**
 * What happened, day by day. Pressing a line goes straight to what it is about; before, a window stood in between. Where each kind leads,
 * reading and removing are those of the older hooks.
 */
import Link from 'next/link';
import { useState } from 'react';
import { fmtDayDivider, fmtTime, parseServerDate } from '@/app/components/glass/format';
import type { Notif, NotifController } from '@/app/components/glass/pages/GlassNotificationsView';
import { useClientNotifications } from '@/app/components/notifications/useClientNotifications';
import { usePhotographerNotifications } from '@/app/components/notifications/usePhotographerNotifications';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { Choice, Dots, Nothing, Sure, Top } from '../kit';
import { Missing, Shape, Sign, type SignName } from '../parts';
import { useTalkWords } from './words';
import './talk.css';

type One = Notif & { when?: string };
const SIGN: Record<string, SignName> = { payment: 'money', tip: 'gift', gift: 'gift', bonus: 'gift', streamfee: 'live', security: 'lock', album: 'photo', review: 'pen', event: 'calendar', booking: 'calendar', photobook: 'book', opportunity: 'camera', photographer: 'camera' };

export function News({ s }: { s: NotifController & { loadFailed?: boolean; again?: () => void } }) {
  const w = useTalkWords(), n = w.news, { t, language } = useLanguage(), { formatPriceIso } = useCurrency(), [ask, setAsk] = useState<'read' | 'all' | null>(null), all = s.notifications, days: { name: string; list: One[] }[] = [];
  for (const x of s.filteredNotifications as One[]) { const d = parseServerDate(x.when), name = d ? fmtDayDivider(d, t, language) : ''; if (days.at(-1)?.name !== name) days.push({ name, list: [] }); days.at(-1)!.list.push(x); }
  const kinds = s.filterOptions.filter((o) => o.value === 'all' || o.value === s.activeFilter || all.some((x) => x.type === o.value)), goes = (x: One) => { const d = s.getNotificationDest(x); return d && x.referenceId ? `${d}${d.includes('?') ? '&' : '?'}highlight=${encodeURIComponent(x.referenceId)}` : d; };
  return (
    <main className="ln kt" data-no-translate=""><div className="ln-in nw">
      {!s.loading && !all.length && !s.loadFailed ? <Nothing title={n.none} line={n.noneLine} /> : (
        <><Top title={n.title} line={s.loading || s.loadFailed ? undefined : s.unreadCount > 0 ? n.unread(s.unreadCount) : n.seen}>{s.unreadCount > 0 && <button type="button" className="ln-btn ln-btn-line" onClick={() => void s.markAllAsRead()}>{n.readAll}</button>}{all.length > 0 && <Dots label={n.deeds} deeds={[all.some((x) => x.read) && { word: n.clear, go: () => setAsk('read') }, { word: n.clearAll, bad: true, go: () => setAsk('all') }]} />}</Top>
          {kinds.length > 2 && <div className="kt-tools"><Choice value={s.activeFilter} onChange={s.setActiveFilter} label={n.kind} options={kinds.map((o) => [o.value, o.value === 'all' ? n.all : t(o.label)])} /></div>}
          {s.loading ? <div role="status" className="ib-wait"><Shape h={74} /><Shape h={74} /><Shape h={74} /></div> : s.loadFailed && !all.length ? <Missing say={n.missing} again={w.again} onAgain={() => s.again?.()} />
            : !days.length ? <p className="hm-quiet">{n.noKind}</p> : days.map((d, i) => (
              <section key={`${d.name}${i}`}>{d.name && <h2 className="ib-day">{d.name}</h2>}<ul className="nw-list">{d.list.map((x) => {
                const to = goes(x), seen = () => { if (!x.read) void s.markAsRead(x.id); }, title = t(x.title), body = <><span className="nw-sign" data-kind={x.type}><Sign name={SIGN[x.type] ?? 'bell'} size={22} /></span><b>{title}{!x.read && <em>{n.isNew}</em>}</b><span>{t(x.message)}{x.amount ? ` + ${formatPriceIso(x.amount)}` : ''}</span><time>{x.when ? fmtTime(x.when, language) : x.timestamp}</time></>;
                return <li key={x.id} data-new={!x.read || undefined}>{to ? /^https?:/.test(to) ? <a href={to} onClick={seen}>{body}</a> : <Link href={to} onClick={seen}>{body}</Link> : <button type="button" onClick={seen}>{body}</button>}<Dots label={n.more(title)} deeds={[!x.read && { word: n.markOne, go: seen }, { word: n.gone, bad: true, go: () => void s.deleteNotification(x.id) }]} /></li>;
              })}</ul></section>))}</>
      )}
      {ask && <Sure bad title={ask === 'read' ? n.sureRead : n.sureAll} line={ask === 'read' ? n.sureReadLine : n.sureAllLine} yes={n.yes} onNo={() => setAsk(null)} onYes={() => { setAsk(null); void (ask === 'read' ? s.deleteAllRead() : s.deleteAllNotificationsConfirmed()); }} />}
    </div></main>
  );
}
export const PhotographerNews = () => <News s={usePhotographerNotifications({ escapeHandledByView: true }) as unknown as NotifController} />;
export const CustomerNews = ({ role }: { role: 'client' | 'event-coordinator' }) => <News s={useClientNotifications(role, { escapeHandledByView: true }) as unknown as NotifController} />;
