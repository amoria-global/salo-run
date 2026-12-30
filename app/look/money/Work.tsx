'use client';
/** The photographer's books: what came in and went out, the full list, the payroll report, and the wallet of all three roles. */
import { useCallback, useEffect, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import type { AllTransactionsController } from '@/app/components/transactions/useAllTransactions';
import type { PayrollReportController } from '@/app/components/transactions/usePayrollReport';
import type { PhotographerTransactionsController } from '@/app/components/transactions/usePhotographerTransactions';
import WithdrawModal from '@/app/components/WithdrawModal';
import { fmtDay } from '@/app/components/glass/format';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { useTheme } from '@/app/context/ThemeContext';
import { Can } from '@/app/lib/usePermissions';
import { formatWalletMovement, getFilterTags, selectWalletStats, type MoneyItem } from '@/lib/moneyView';
import { getMyWalletMovements, type WalletDTO, type WalletMovementDTO } from '@/lib/walletApi';
import Dialog from '../Dialog';
import { Choice, Find, Top, useKitWords } from '../kit';
import { Missing, Shape, named } from '../parts';
import type { Role } from '../rooms';
import { Columns, Lines, Pages, Sums, Title, type Line } from './parts';
import { useMoneyWords } from './words';
import './money.css';

/** Money that went out carries its minus before the currency, as on a bank statement. */
const signed = (n: number, money: (n: number, c?: string) => string, c?: string) => `${n < 0 ? '− ' : ''}${money(Math.abs(n), c)}`;
const PERIODS = ['1W', '1M', '3M', '6M', '1Y'] as const;
const STATE: Record<string, [string, Line['tone']]> = { completed: ['Completed', 'good'], paid: ['Paid', 'good'], pending: ['Pending', 'wait'], in_progress: ['In progress', 'blue'], withdrawn: ['Withdrawn', undefined], initiated: ['Initiated', 'blue'], failed: ['Failed', 'bad'] };

export function Transactions({ ctl: c, modals }: { ctl: PhotographerTransactionsController; modals: ReactNode }) {
  const w = useMoneyWords(), { formatPriceIso: money } = useCurrency(), { t, language } = useLanguage(), withdraw = () => (c.hasPaymentAccount === false ? c.setShowSetupModal(true) : c.setShowWithdrawModal(true));
  const goal = money(c.platformConfig.photographer.bonusAmount, c.platformConfig.photographer.bonusCurrencyId), got = c.wallet?.balanceBonuses != null ? money(c.wallet.balanceBonuses) : money(c.bonusStatus.amount ?? 0, c.bonusStatus.currencyAbbreviation), done = Math.min(c.completedEventsCount, c.BONUS_THRESHOLD);
  return (
    <>
      <main className="ln kt mo" data-no-translate=""><div className="ln-in">
        <Top title={w.work.title} line={w.work.line}><button type="button" className="ln-btn ln-btn-pink" onClick={withdraw}>{w.withdraw}</button><button type="button" className="ln-btn ln-btn-line" onClick={() => c.setShowReportModal(true)}>{w.report}</button></Top>
        {c.walletError && <p className="wrong" role="alert">{w.noWallet}</p>}
        <Sums list={[[w.sums.earned, money(c.totalCompleted + c.totalPending + c.totalWithdrawn)], [w.sums.done, money(c.totalCompleted)], [w.sums.way, money(c.totalPending)], [w.sums.out, money(c.totalWithdrawn)]]} />
        <section aria-labelledby="mo-went"><Title id="mo-went" text={c.activeTimeFilter === '1W' || c.activeTimeFilter === '1M' ? w.wentDays : w.went}><Choice value={c.activeTimeFilter} onChange={c.setActiveTimeFilter} label={w.period} options={PERIODS.map((p) => [p, w.periods[p]])} /></Title><Columns points={c.earningsData} format={money} /></section>
        <section aria-labelledby="mo-list"><Title id="mo-list" text={w.historyWork} />
          {c.isLoading && !c.transactions.length ? <Shape h={260} /> : !c.transactions.length ? (c.transactionsError ? <Missing say={w.missing} again={w.again} onAgain={() => void c.fetchData(c.currentPage)} /> : <p className="hm-quiet"><b>{w.none}.</b> {w.noneLine}</p>) : (
            <><Lines rows={c.transactions.map((x) => { const [say, tone] = STATE[x.status] ?? STATE.initiated; return { id: String(x.id), day: fmtDay(x.when, language, { short: true }) || x.date, name: named(t(x.clientName)), what: [x.serviceType !== x.clientName && t(x.serviceType), x.method && x.method !== '-' && x.method].filter(Boolean).join(', '), amount: signed(x.amountNum, money), state: t(say), tone, number: x.transactionId, main: x.status === 'completed' ? { word: w.receipt, quiet: true, go: () => c.handleDownloadReceipt(x) } : undefined, deeds: [{ word: w.details, go: () => c.handleViewTransaction(x) }] }; })} /><Pages at={c.currentPage + 1} of={c.totalPages} go={(n) => void c.fetchData(n - 1)} /></>
          )}</section>
        <div className="mo-two">
          <section aria-labelledby="mo-tips"><Title id="mo-tips" text={w.tips}>{c.tipsData.length > 0 && <button type="button" className="ln-text" onClick={() => c.setShowTipsModal(true)}>{w.all}</button>}</Title><p className="mo-big">{money(c.totalTips)}</p>{!c.tipsData.length ? <p className="hm-quiet">{w.tipsNone}</p> : <ul className="few">{c.tipsData.slice(0, 3).map((x) => <li key={x.id}><p><b>{named(x.clientName)}</b><small>{named(x.eventName)}, {x.date}</small></p><strong>{money(x.amount)}</strong></li>)}</ul>}</section>
          <section aria-labelledby="mo-bonus"><Title id="mo-bonus" text={w.bonus} /><div className="rc-left"><span className="stub-ring" style={{ '--p': c.BONUS_THRESHOLD > 0 ? done / c.BONUS_THRESHOLD : 0 } as CSSProperties} role="img" aria-label={w.bonusOf(done, c.BONUS_THRESHOLD)}><b data-plain="">{done}/{c.BONUS_THRESHOLD}</b></span>
            <div><strong>{c.bonusApproved ? got : goal}</strong><p>{c.bonusApproved ? w.bonusGot : c.bonusPending ? w.bonusWait : c.bonusRejected ? w.bonusNo : w.bonusGoal(c.BONUS_THRESHOLD, goal)}</p>{c.bonusRejected && c.bonusStatus.adminComment && <p className="ln-fine">{c.bonusStatus.adminComment}</p>}{!c.bonusReached && <p className="ln-fine">{w.bonusLeft(c.eventsToBonus)}</p>}</div></div></section>
        </div>
      </div></main>
      {modals}
    </>
  );
}

const FILTERS = ['All', 'Pending', 'In progress', 'Initiated', 'Completed'];
export function AllTransactions({ ctl: c, modals }: { ctl: AllTransactionsController; modals: ReactNode }) {
  const w = useMoneyWords(), { formatPriceIso: money } = useCurrency(), { t, language } = useLanguage();
  return (
    <>
      <main className="ln kt mo" data-no-translate=""><div className="ln-in"><Top title={w.book.title} line={w.book.line} />
        <div className="kt-tools"><Choice value={c.filterStatus} onChange={c.setFilterStatus} label={w.filter} options={FILTERS.map((f) => [f, t(f)])} /><Find value={c.searchQuery} onChange={c.setSearchQuery} label={w.search} /></div>
        <section aria-label={w.filter}>
          {c.isLoading && !c.transactions.length ? <Shape h={320} /> : c.transactionsError && !c.transactions.length ? <Missing say={w.missing} again={w.again} onAgain={() => void c.fetchTransactions(c.currentPage)} /> : !c.transactions.length ? <p className="hm-quiet"><b>{w.none}.</b> {w.noneLine}</p> : !c.filteredTransactions.length ? <p className="hm-quiet"><b>{w.no}.</b> {w.noLine}</p>
            : <Lines rows={c.filteredTransactions.map((x) => { const [say, tone] = STATE[String(x.status).toLowerCase().replace(/ /g, '_')] ?? [String(x.status), 'blue' as const], here = c.highlightId != null && String(x.id) === c.highlightId; return { id: String(x.id), day: fmtDay(x.when, language) || x.date, /* The ledger names nobody, on purpose; what it was for is the name of the line. */ name: named(x.client && x.client !== 'N/A' ? x.client : t(x.service)), what: [x.client && x.client !== 'N/A' && t(x.service), x.method && !['N/A', '-'].includes(x.method) && x.method].filter(Boolean).join(', '), amount: signed(Number(x.amount), money, x.currency), state: t(say), tone, number: x.transactionId, mark: here, refTo: here ? (c.highlightRowRef as unknown as Ref<HTMLLIElement>) : undefined, deeds: [{ word: w.details, go: () => c.handleView(x) }, { word: w.receipt, go: () => c.handleDownload(x) }] }; })} />}
          <Pages at={c.currentPage + 1} of={c.totalPages} go={(n) => void c.fetchTransactions(n - 1)} /></section>
      </div></main>
      {modals}
    </>
  );
}

export function Payroll({ ctl: c }: { ctl: PayrollReportController }) {
  const w = useMoneyWords(), { formatPriceIso: money } = useCurrency(), p = w.payroll, { t, language } = useLanguage(), d = c.payrollData, day = (s: string) => fmtDay(s, language) || s, span = /^From (.+) - (.+)$/.exec(d.period ?? ''), { reportRef } = c;
  return (
    <main className="ln kt mo" data-no-translate=""><div className="ln-in"><Top title={p.title} line={p.line(span ? day(span[1]) : d.period, span ? day(span[2]) : '', d.generatedDate ? day(d.generatedDate) : '')}><button type="button" className="ln-btn ln-btn-pink" disabled={c.loading || c.loadError} onClick={c.handleDownloadPDF}>{p.print}</button></Top>
      {c.loading ? <div role="status" style={{ marginTop: 30 }}><Shape h={320} /></div> : c.loadError ? <Missing say={p.missing} again={w.again} onAgain={() => window.location.reload()} /> : (
        <div id="printable-report" ref={reportRef}><Sums list={[[w.sums.all, money(d.total)], [w.sums.paid, money(d.paid)], [w.sums.open, money(d.pending)], [w.sums.unfinished, money(d.initial)]]} />
          {!d.transactions.length ? <p className="hm-quiet">{p.none}</p> : (
            <table className="pay-table"><thead><tr>{p.cols.map((x, i) => <th key={x} scope="col" data-num={i === 3 || undefined}>{x}</th>)}</tr></thead>
              <tbody>{d.transactions.map((x) => <tr key={x.id}><td data-label={p.cols[0]}>{day(x.date)}</td><td data-label={p.cols[1]}>{named(x.description)}</td><td data-label={p.cols[2]}>{t(x.type)}</td><td data-label={p.cols[3]} data-num="">{money(x.amount)}</td><td data-label={p.cols[4]}><span className="kt-state" data-tone={x.status === 'Paid' ? 'good' : x.status === 'Pending' ? 'wait' : 'blue'}>{t(x.status === 'Initial' ? 'Not completed' : x.status)}</span></td></tr>)}</tbody>
              <tfoot><tr><th scope="row" colSpan={3}>{w.sums.all}</th><td data-num="">{money(d.total)}</td><td /></tr></tfoot></table>
          )}</div>
      )}</div></main>
  );
}

/** Everything that went in and out of the wallet. Which rows a role sees, and what they are called, is moneyView's. */
function Moves({ role }: { role: Role }) {
  const w = useMoneyWords(), k = useKitWords(), { t, language } = useLanguage(), { formatPriceIso } = useCurrency(), [got, setGot] = useState<{ rows: WalletMovementDTO[]; at: number; of: number } | null | undefined>(), [kind, setKind] = useState('All'), [open, setOpen] = useState<MoneyItem | null>(null);
  const load = useCallback((page: number) => getMyWalletMovements(page, 50).then((r) => setGot({ rows: r.content, at: r.number, of: r.totalPages }), () => setGot(null)), []);
  useEffect(() => { void load(0); }, [load]);
  const items = (got?.rows ?? []).map((m) => formatWalletMovement(m, role)).filter((m): m is MoneyItem => !!m), kinds = getFilterTags(role).filter((f) => f === 'All' || f === kind || items.some((m) => m.tag === f)), shown = items.filter((m) => kind === 'All' || m.tag === kind);
  const sum = (m: MoneyItem) => `${m.direction === 'in' ? '+' : '−'} ${formatPriceIso(m.amount)}`, when = (m: MoneyItem) => new Date(m.timestamp).toLocaleString(language, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  return (
    <section aria-labelledby="mo-act"><Title id="mo-act" text={w.wallet.activity}>{kinds.length > 2 && <Choice value={kind} onChange={setKind} label={w.filter} options={kinds.map((f) => [f, t(f)])} />}</Title>
      {got === undefined ? <Shape h={260} /> : !got ? <Missing say={w.missing} again={w.again} onAgain={() => { setGot(undefined); void load(0); }} /> : !items.length ? <p className="hm-quiet"><b>{w.none}.</b> {w.noneLine}</p>
        : <Lines rows={shown.map((m) => ({ id: m.id, day: fmtDay(m.timestamp, language, { short: true }), name: t(m.title), what: m.subtitle ?? '', amount: sum(m), state: t(m.tag), tone: m.direction === 'in' ? 'good' : undefined, main: { word: w.details, quiet: true, go: () => setOpen(m) }, deeds: [] }))} />}
      {got && <Pages at={got.at + 1} of={got.of} go={(n) => { setGot(undefined); void load(n - 1); }} />}
      {open && <Dialog labelledBy="mv-t" onClose={() => setOpen(null)} closeLabel={k.close}><h2 id="mv-t">{t(open.title)}</h2><p className="mo-big">{sum(open)}</p><dl className="kt-facts">{([[w.payroll.cols[0], when(open)], [w.payroll.cols[1], open.subtitle], [w.payroll.cols[2], t(open.tag)], [w.one.cur, open.originalAmount && open.originalCurrency && open.originalCurrency !== 'USD' ? `${open.originalCurrency} ${open.originalAmount.toLocaleString(language)}` : '']] as [string, string | undefined][]).filter(([, v]) => v).map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl></Dialog>}
    </section>
  );
}

/** The wallet. {@code shared}: seen inside somebody else's workspace, where taking money out and the history stay with the owner. */
export function WalletPage({ role, wallet, loading, error, reload, shared = false }: { role: Role; wallet: WalletDTO | null; loading: boolean; error: string | null; reload: () => void; shared?: boolean }) {
  const w = useMoneyWords(), o = w.wallet, { t, language } = useLanguage(), { colors, actualTheme } = useTheme(), { formatPriceIso } = useCurrency(), [out, setOut] = useState(false), stats = wallet ? selectWalletStats(wallet, role) : null, cards = stats?.cards.filter((x) => !x.hidden) ?? [];
  return (
    <>
      <main className="ln kt mo" data-no-translate=""><div className="ln-in"><Top title={o.title} line={role === 'client' ? o.client : role === 'photographer' ? o.photographer : o.organizer} />
        {loading ? <div role="status" style={{ marginTop: 30 }}><Shape h={236} w="min(430px, 100%)" r={18} /></div> : error || !wallet || !stats ? <Missing say={<>{o.missing} {error && t(error)}</>} again={w.again} onAgain={reload} /> : (
          <div className="wal">
            <article className="hm-card" data-metal="navy"><i aria-hidden="true" /><p>{t(stats.hero.label)}</p><strong>{formatPriceIso(stats.hero.value)}</strong>{stats.pendingChip && <dl><div><dt>{t(stats.pendingChip.label)}</dt><dd>{formatPriceIso(stats.pendingChip.value)}</dd></div></dl>}{!shared && <Can permission="payments.manage"><div className="ln-acts"><button type="button" className="ln-btn hm-white" onClick={() => setOut(true)}>{o.out}</button></div></Can>}</article>
            <div>{wallet.status !== 'ACTIVE' && <p className="wrong" role="status"><b>{o.stopped}.</b> {wallet.suspensionReason && t(wallet.suspensionReason.replaceAll('_', ' '))} {wallet.suspendedAt && o.since(new Date(wallet.suspendedAt).toLocaleDateString(language, { day: 'numeric', month: 'long' }))}</p>}
              {cards.length > 0 && <><Title id="mo-in" text={o.inside} /><dl className="wal-in">{cards.map((x) => <div key={x.label}><dt>{t(x.label)}</dt><dd>{formatPriceIso(x.value)}</dd></div>)}</dl></>}{shared && <p className="ln-fine">{o.shared}</p>}</div>
          </div>
        )}
        {wallet && !shared && <Moves role={role} />}
      </div></main>
      {!shared && <WithdrawModal isOpen={out} onClose={() => { setOut(false); reload(); }} role={role} colors={colors} actualTheme={actualTheme} />}
    </>
  );
}
