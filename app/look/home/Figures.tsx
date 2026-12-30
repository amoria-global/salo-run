'use client';
/**
 * Money and how it went, last on the page and in plain words. Every figure is the server's own, from the same calls as the older homes:
 * nothing is added up here. A photographer's goal is a ring that closes, never a line that fills.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState, type CSSProperties } from 'react';
import { trendChip, periodQuery, progress, activityRows, type Period, type RawActivity, type Trend } from '@/app/components/glass/home/homeData';
import type { PerfPoint, Wallet } from '@/app/components/glass/home/useHomeData';
import { useGoals } from '@/app/components/glass/home/useGoals';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { useTheme } from '@/app/context/ThemeContext';
import { getActiveWorkspaceId } from '@/app/lib/workspace';
import { useWorkspace } from '@/app/providers/WorkspaceProvider';
import { rowsOf, useAsk } from '../ask';
import { useFrame } from '../Frame';
import { Missing, Shape, Sum, named } from '../parts';
import { baseOf, type Role } from '../rooms';
import { Head } from './Home';
import { useHomeWords, type HomeWords } from './words';

const WithdrawModal = dynamic(() => import('@/app/components/WithdrawModal'), { ssr: false });
const GoalsSheet = dynamic(() => import('@/app/components/glass/home/GoalsSheet'), { ssr: false });

type Rec = Record<string, Trend | number | undefined>;
type Fig = { word: keyof HomeWords['figures']; trend: string; money?: boolean; rating?: boolean; plain?: string; goal?: 'targetEarnings' | 'targetPending' | 'targetClients' | 'targetRatings' };
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);
/** Where each role's figures come from. {@code plain}: the name in the answer without trends, used until the trends are there. */
const OF: Record<Role, { api: string; perf: (p: Period, q: string, from: string, to: string) => string; figs: Fig[]; activity: string; chart: keyof HomeWords['figures']; count: keyof HomeWords['figures'] }> = {
  client: { api: '/api/remote/customer/analytics', perf: (p, _q, f, t) => (p === 'custom' ? `period=custom&startDate=${f}&endDate=${t}` : `period=${p}`), activity: '/api/remote/customer/analytics/recent-activities?size=6', chart: 'spent', count: 'bookings',
    figs: [{ word: 'spent', trend: 'totalSpent', plain: 'totalSpent', money: true }, { word: 'due', trend: 'pending', plain: 'pendingAmount', money: true }, { word: 'bookings', trend: 'bookings', plain: 'totalBookings' }, { word: 'gifts', trend: 'gifts', plain: 'gifts', money: true }, { word: 'favorites', trend: 'favorites', plain: 'bookmarkedPhotographers' }] },
  'event-coordinator': { api: '/api/remote/coordinator/analytics', perf: (p, _q, f, t) => (p === 'custom' ? `period=custom&startDate=${f}&endDate=${t}` : `period=${p}`), activity: '/api/remote/coordinator/notifications?page=0&size=6', chart: 'revenue', count: 'events',
    figs: [{ word: 'revenue', trend: 'totalRevenue', plain: 'totalRevenue', money: true }, { word: 'streams', trend: 'streamFees', money: true }, { word: 'due', trend: 'pending', plain: 'totalPending', money: true }, { word: 'events', trend: 'events', plain: 'totalEvents' }, { word: 'crew', trend: 'photographers', plain: 'totalPhotographers' }] },
  photographer: { api: '/api/remote/photographer/analytics', perf: (_p, q) => q, activity: '/api/remote/photographer/activities', chart: 'earned', count: 'bookings',
    figs: [{ word: 'earned', trend: 'totalEarnings', money: true, goal: 'targetEarnings' }, { word: 'payouts', trend: 'pendingPayouts', plain: 'pendingPayments', money: true, goal: 'targetPending' }, { word: 'clients', trend: 'clients', goal: 'targetClients' }, { word: 'rating', trend: '', plain: 'averageRating', rating: true, goal: 'targetRatings' }] },
};
const PERIODS: Period[] = ['today', 'week', 'month', 'custom'];

export default function Figures({ role }: { role: Role }) {
  const w = useHomeWords(), m = w.money, o = OF[role], base = baseOf(role), { currency } = useCurrency(), { colors, actualTheme } = useTheme(), { isShared, isCollaborator } = useWorkspace(), { visible } = useFrame();
  const [period, setPeriod] = useState<Period>('week'), [from, setFrom] = useState(''), [to, setTo] = useState(''), [out, setOut] = useState(false), [aims, setAims] = useState(false);
  const photographer = role === 'photographer', custom = period === 'custom' && from && to, p: Period = period === 'custom' && !custom ? 'week' : period, q = periodQuery(p, { from, to });
  const [plain] = useAsk<Rec>(o.api), [trends, askTrends] = useAsk<Record<string, Trend>>(`${o.api}/trends?${q.trends}`);
  const [perf, askPerf] = useAsk<PerfPoint[]>(photographer ? `/api/remote/photographer/performance?${q.performance}` : `${o.api}/performance?${o.perf(p, '', from, to)}`);
  // The wallet is the person's own: never asked for inside somebody else's workspace.
  const ownMoney = !isCollaborator && !isShared && !getActiveWorkspaceId() && visible({ key: 'Wallet', word: 'wallet', href: '', requires: ['payments.view'] });
  const [wallet, askWallet] = useAsk<Wallet>(ownMoney ? '/api/remote/wallet/me' : null);
  const [acts] = useAsk<Record<string, unknown>[] | { content?: Record<string, unknown>[] }>(photographer ? `${o.activity}?displayCurrency=${encodeURIComponent(currency)}` : o.activity);
  const goals = useGoals(photographer && !isShared), aim = goals.active;
  const tr = (trends.state === 'here' ? trends.data ?? {} : {}) as Record<string, Trend>, pl = (plain.state === 'here' ? plain.data ?? {} : {}) as Rec;
  // The server takes money fields away for a collaborator. Then it says so, instead of showing a nought that is not true.
  const hidden = isCollaborator || (photographer && trends.state === 'here' && !('totalEarnings' in tr) && 'clients' in tr);

  return (
    <section aria-labelledby="hm-money" className="hm-money"><Head id="hm-money" title={m.title} />
      <div className="hm-purse">
        {ownMoney && (
          <article className="hm-card" data-metal="navy">
            <i aria-hidden="true" /><p>{m.wallet}</p>
            {wallet.state === 'loading' ? <Shape h={44} w={190} /> : wallet.state === 'missing' ? <button type="button" className="ln-text" onClick={askWallet}>{w.missing} {w.again}</button> : <strong><Sum amount={num(wallet.data?.balanceAvailable)} /></strong>}
            {wallet.state === 'here' && photographer && <dl><div><dt>{m.pending}</dt><dd><Sum amount={num(wallet.data?.pendingAmount)} /></dd></div><div><dt>{m.bonus}</dt><dd><Sum amount={num(wallet.data?.balanceBonuses)} /></dd></div></dl>}
            <div className="ln-acts"><button type="button" className="ln-btn ln-btn-2 hm-white" onClick={() => setOut(true)}>{m.withdraw}</button><Link href={photographer ? `${base}/transaction` : `${base}/payments`} className="ln-text">{m.history}</Link></div>
          </article>
        )}
        <div className="hm-went">
          <header><h3><Went text={m.ago} /></h3>
            <div className="ln-chips" role="group">{PERIODS.map((x) => <button key={x} type="button" className="ln-chip" aria-pressed={period === x} onClick={() => setPeriod(x)}>{m[x]}</button>)}{photographer && !isShared && <button type="button" className="ln-chip hm-aim" onClick={() => setAims(true)}>{aim ? named(aim.name) : m.goal}</button>}</div></header>
          {period === 'custom' && <div className="hm-days"><label>{m.from}<input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label><label>{m.to}<input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label></div>}
          {hidden && <p className="ln-fine">{m.hidden}</p>}
          {trends.state === 'missing' ? <Missing say={w.missing} again={w.again} onAgain={askTrends} /> : (
            <ul className="hm-figs">{o.figs.filter((f) => !(hidden && f.money)).map((f) => {
              const v = f.trend && tr[f.trend]?.value !== undefined ? num(tr[f.trend]?.value) : f.plain ? num(pl[f.plain]) : 0, chip = f.trend ? trendChip(tr[f.trend]) : null, part = aim && f.goal ? progress(v, aim[f.goal]) : null;
              return (
                <li key={f.word}>{part !== null && <i className="hm-ring" style={{ '--p': part } as CSSProperties} role="img" aria-label={m.of(Math.round(part * 100))} />}
                  <span>{w.figures[f.word]}</span>
                  <b>{trends.state === 'loading' && plain.state === 'loading' ? <Shape h={30} w={84} /> : f.money ? <Sum amount={v} /> : f.rating ? <>{v.toFixed(1)} <small>{w.figures.outOf}</small></> : v}</b>
                  {chip && <small data-way={chip.kind}>{chip.kind === 'flat' ? m.same : chip.kind === 'up' ? m.more(chip.percent) : m.less(chip.percent)}</small>}
                </li>
              );
            })}</ul>
          )}
          {perf.state === 'loading' ? <Shape h={150} /> : perf.state === 'missing' ? <Missing say={w.missing} again={w.again} onAgain={askPerf} /> : <Bars points={Array.isArray(perf.data) ? perf.data : []} hidden={hidden} money={w.figures[o.chart]} count={w.figures[o.count]} />}
        </div>
      </div>
      <Lately role={role} rows={rowsOf(acts)} state={acts.state} base={base} showAll={!hidden} />
      {out && <WithdrawModal isOpen={out} onClose={() => { setOut(false); askWallet(); }} role={role} colors={colors as unknown as Record<string, string>} actualTheme={actualTheme} />}
      {aims && <GoalsSheet open={aims} onClose={() => setAims(false)} goals={goals} onPeriod={setPeriod} />}
    </section>
  );
}
const Went = ({ text }: { text: string }) => <>{text.replace(/[{}]/g, '')}</>;

/** The days as columns of light. The figure of a day is read by resting on it, with the keyboard, or in the sentence below. */
function Bars({ points, hidden, money, count }: { points: PerfPoint[]; hidden: boolean; money: string; count: string }) {
  const w = useHomeWords(), { language } = useLanguage(), { formatPriceIso } = useCurrency(), [at, setAt] = useState<number | null>(null);
  const value = (p: PerfPoint) => num(hidden ? p.value2 : p.value1), top = Math.max(...points.map(value), 0), best = points.findIndex((p) => value(p) === top), shown = at ?? best;
  const day = useMemo(() => (p: PerfPoint, long = false) => { const d = p.date ? new Date(`${p.date.slice(0, 10)}T12:00`) : null; return d && !Number.isNaN(+d) ? d.toLocaleDateString(language, long ? { weekday: 'long', day: 'numeric', month: 'long' } : points.length > 12 ? { day: 'numeric' } : { weekday: 'short' }) : p.day; }, [language, points.length]);
  if (!top) return <p className="hm-quiet">{w.money.quiet}</p>;
  const p = points[shown], say = `${day(p, true)}. ${hidden ? '' : `${money}: ${formatPriceIso(num(p.value1))}. `}${count}: ${num(p.value2)}`;
  return (
    <figure className="hm-bars" onPointerLeave={() => setAt(null)}>
      <figcaption role="status">{at === null ? `${w.money.best(day(points[best], true))}. ${hidden ? num(points[best].value2) : formatPriceIso(num(points[best].value1))}` : say}</figcaption>
      <div style={{ '--n': points.length } as CSSProperties}>
        {points.map((x, i) => <button key={i} type="button" data-on={shown === i || undefined} aria-label={`${day(x, true)}. ${hidden ? '' : `${money}: ${formatPriceIso(num(x.value1))}. `}${count}: ${num(x.value2)}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}><i style={{ height: `${Math.max(value(x) ? 5 : 1.5, (value(x) / top) * 100)}%` }} />{(points.length <= 12 || i % 5 === 0) && <span>{day(x)}</span>}</button>)}
      </div>
    </figure>
  );
}

function Lately({ role, rows, state, base, showAll }: { role: Role; rows: Record<string, unknown>[]; state: string; base: string; showAll: boolean }) {
  const w = useHomeWords(), l = w.lately, { t, language } = useLanguage(), photographer = role === 'photographer';
  const lines = photographer ? activityRows(rows as RawActivity[]).map((r) => ({ key: r.key, name: r.title, link: r.link, amount: r.amount, currency: r.currency, tone: r.kind === 'payment' ? r.tone : null, date: '' }))
    : rows.slice(0, 6).map((r, i) => ({ key: String(r.id ?? i), name: String(r.title ?? r.message ?? ''), link: null, amount: null, currency: null, tone: null, date: String(r.createdAt ?? '') }));
  if (state === 'missing') return null;
  return (
    <div className="hm-lately"><Head id="hm-lately" title={l.title} href={showAll ? (photographer ? `${base}/transaction` : `${base}/notifications`) : undefined} all={l.all} />
      {state === 'loading' ? <Shape h={120} /> : !lines.length ? <p className="hm-quiet">{l.none}</p> : (
        <ul>{lines.map((r) => {
          const inner = <><b>{named(t(r.name))}</b>{r.tone && <small data-tone={r.tone}>{r.tone === 'success' ? l.done : r.tone === 'pending' ? l.open : r.tone === 'error' ? l.failed : ''}</small>}{r.date && <small>{new Date(r.date).toLocaleDateString(language, { day: 'numeric', month: 'long' })}</small>}{r.amount !== null && r.currency && <span>{r.currency} {Math.round(r.amount * 100) / 100 === Math.round(r.amount) ? Math.round(r.amount).toLocaleString('en') : r.amount.toFixed(2)}</span>}</>;
          return <li key={r.key}>{r.link ? <Link href={r.link}>{inner}</Link> : <p>{inner}</p>}</li>;
        })}</ul>
      )}
    </div>
  );
}
