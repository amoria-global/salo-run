'use client';
/**
 * Payments of a client and of an organizer. What is still to pay comes first, then what came in, then every receipt. Sums, rules about what
 * may be paid or released, and all windows are those of useClientPayments and useCoordinatorPayments.
 */
import type { ReactNode, Ref } from 'react';
import type { ClientPaymentsController, PaymentStatus } from '@/app/components/payments/useClientPayments';
import type { CoordinatorPaymentsController } from '@/app/components/payments/useCoordinatorPayments';
import { fmtDay } from '@/app/components/glass/format';
import type { RowPayment } from '@/app/components/glass/pages/GlassClientPayments';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { isOwedType } from '@/lib/owedPayments';
import { useFrame } from '../Frame';
import { Choice, Top } from '../kit';
import { Missing, Shape, named } from '../parts';
import { Columns, Lines, Pages, Sums, Title, type Line } from './parts';
import { useFrameWords } from '../words';
import { useMoneyWords } from './words';

const TONE: Record<PaymentStatus, Line['tone']> = { paid: 'good', pending: 'wait', failed: 'bad', refunded: undefined, partially_paid: 'blue' }, SAY: Record<PaymentStatus, string> = { paid: 'Paid', pending: 'Pending', failed: 'Failed', refunded: 'Refunded', partially_paid: 'Partially paid' };
const PERIODS = ['1W', '1M', '3M', '6M', '1Y'] as const;

type Shared = { totalPaid: number; totalPending: number; totalFailed: number; formatPrice: (n: number, c?: string) => string; activeTimeFilter: string; spendingData: { date: string; value: number }[] };
function Due({ c }: { c: Shared }) {
  const w = useMoneyWords(), { formatPriceIso: money } = useCurrency(), { top } = useFrame(), due = top.pendingPaymentWarning;
  if (c.totalPending <= 0) return null;
  return <section className="due"><div><h2>{w.paid.due}</h2><strong>{money(c.totalPending)}</strong><p>{due ? w.paid.first(named(due.firstEvent)) : w.paid.dueLine}</p></div><button type="button" className="ln-btn ln-btn-pink" onClick={() => void top.openPendingPayment()}>{w.paid.pay}</button></section>;
}
function Went({ c, set }: { c: Shared; set: (p: never) => void }) {
  const w = useMoneyWords(), { formatPriceIso: money } = useCurrency();
  return <section aria-labelledby="mo-went"><Title id="mo-went" text={c.activeTimeFilter === '1W' || c.activeTimeFilter === '1M' ? w.wentDays : w.went}><Choice value={c.activeTimeFilter} onChange={(v) => set(v as never)} label={w.period} options={PERIODS.map((p) => [p, w.periods[p]])} /></Title><Columns points={c.spendingData} format={money} /></section>;
}
const sumsOf = (c: Shared, w: ReturnType<typeof useMoneyWords>, money: (n: number) => string): [string, ReactNode][] => [[w.sums.paid, money(c.totalPaid)], [w.sums.open, money(c.totalPending)], [w.sums.all, money(c.totalPaid + c.totalPending)], ...(c.totalFailed > 0 ? [[w.sums.failed, money(c.totalFailed)] as [string, ReactNode]] : [])];

/** What may be done with a payment. The conditions are the older rows', word for word. {@code escrow}: only a client releases money. */
export function useLine(escrow: boolean, format: (n: number) => string, on: { pay: (p: never) => void; receipt: (p: never) => void; view: (p: never) => void }, mark?: { id: string | null; ref: Ref<HTMLLIElement> }) {
  const w = useMoneyWords(), { t } = useLanguage();
  return (p: RowPayment & { declarationId?: string }, day: string): Line => {
    const held = escrow && p.escrowStatus === 'HELD', owed = isOwedType(p.eventType), done = p.eventCompletionStatus === 'COMPLETED', open = p.status === 'pending' || p.status === 'partially_paid', here = !!mark?.id && String(p.declarationId) === mark.id, x = p as never;
    return {
      id: String(p.declarationId ?? p.id), day, name: named(p.eventName), what: [p.photographerName && named(p.photographerName), p.eventType && t(p.eventType)].filter(Boolean).join(', '), amount: format(p.amountNum), state: t(SAY[p.status] ?? 'Pending'), tone: TONE[p.status] ?? 'wait', number: p.invoiceNumber, mark: here, refTo: here ? mark!.ref : undefined,
      notes: [held && w.held(p.escrowPercentage ?? 0), escrow && p.escrowStatus === 'RELEASED' && w.freed, held && !done && w.awaiting, open && !held && !owed && w.unfinished].filter((n): n is string => !!n),
      main: open && !held && owed ? { word: w.paid.pay, go: () => on.pay(x) } : held && done ? { word: w.release, go: () => on.pay(x) } : p.status === 'failed' && owed ? { word: w.retry, quiet: true, go: () => on.pay(x) } : p.status === 'paid' ? { word: w.receipt, quiet: true, go: () => on.receipt(x) } : undefined,
      deeds: [{ word: w.details, go: () => on.view(x) }, p.status === 'paid' && held && done && { word: w.receipt, go: () => on.receipt(x) }],
    };
  };
}

export function ClientPayments({ ctl: c, modals }: { ctl: ClientPaymentsController; modals: ReactNode }) {
  const w = useMoneyWords(), { formatPriceIso: money } = useCurrency(), { language } = useLanguage(), line = useLine(true, money, { pay: c.handlePayNow as never, receipt: c.handleDownloadReceipt as never, view: c.handleViewPayment as never }, { id: c.highlightId, ref: c.highlightRowRef as unknown as Ref<HTMLLIElement> });
  // Everything is known before anything is said, and nothing is pushed down afterwards.
  const say = useFrameWords(), ready = c.paymentsLoaded && c.balanceState !== 'loading', sure = ready && c.balanceState === 'here', clear = sure && c.totalPending <= 0 && c.totalPaid > 0;
  return (
    <>
      <main className="ln kt mo" data-no-translate=""><div className="ln-in">
        <Top title={clear ? w.paid.clear : w.paid.title} line={clear ? w.paid.clearLine : w.paid.line}><button type="button" className="ln-btn ln-btn-line" onClick={() => c.setShowReportModal(true)}>{w.report}</button></Top>
        {!ready ? <div role="status" aria-label={say.loading} style={{ display: 'grid', gap: 20, marginTop: 28 }}><Shape h={120} /><Shape h={420} /></div> : <>
        {sure ? <><Due c={c} /><Sums list={sumsOf(c, w, money)} /></> : <Missing say={w.missing} again={w.again} onAgain={() => void c.retryBalance()} />}
        <section aria-labelledby="mo-list"><Title id="mo-list" text={w.history} />
          {c.paymentsError && !c.payments.length ? <Missing say={w.missing} again={w.again} onAgain={c.retryPayments} /> : !c.payments.length ? <p className="hm-quiet"><b>{w.none}.</b> {w.noneLine}</p> : <><Lines rows={c.payments.map((p) => line(p as never, fmtDay(p.when, language, { short: true }) || p.date))} /><Pages at={c.currentPage} of={c.totalPages} go={c.setCurrentPage} /></>}
        </section>
        <Went c={c} set={c.setActiveTimeFilter as never} />
        <section aria-labelledby="mo-gifts"><Title id="mo-gifts" text={w.gifts}><button type="button" className={`ln-btn ln-btn-2 ${c.hasWithdrawalMethod ? 'ln-btn-navy' : 'ln-btn-line'}`} onClick={() => (c.hasWithdrawalMethod ? c.setShowWithdrawModal(true) : c.setShowGiftsPaymentMethodModal(true))}>{c.hasWithdrawalMethod ? w.withdraw : w.setUp}</button></Title>
          <p className="mo-big">{money(c.totalGifts)}</p>
          {!c.giftStreams.length ? <p className="hm-quiet">{w.giftsNone}</p> : <Lines rows={c.giftStreams.map((s) => ({ id: String(s.id), day: s.date, name: named(s.streamTitle), what: w.givers(s.gifters.length), amount: money(s.gifters.reduce((n, g) => n + g.amount, 0)), state: '', tone: undefined, main: { word: w.who, quiet: true, go: () => c.handleViewGiftSenders(s) }, deeds: [] }))} />}
        </section></>}
      </div></main>
      {modals}
    </>
  );
}

const tone = (s: string): Line['tone'] => (s === 'completed' ? 'good' : s === 'failed' ? 'bad' : 'wait');
/** A bare phone number keeps its first three and its last three digits, as before. */
const giver = (raw: string) => (raw && /^\d+$/.test(raw.replace(/[+\s]/g, '')) ? raw.replace(/(\d{3})\d{4}(\d{3})/, '$1****$2') : raw || 'Anonymous');

export function OrganizerPayments({ ctl: c, modals }: { ctl: CoordinatorPaymentsController; modals: ReactNode }) {
  const w = useMoneyWords(), { formatPriceIso: money } = useCurrency(), { t, language } = useLanguage(), line = useLine(false, money, { pay: c.handlePayNow as never, receipt: c.handleDownloadReceipt as never, view: c.handleViewPayment as never }), waiting = !c.paymentsLoaded || (c.isLoadingPayments && !c.payments.length), label = (s: string) => t(s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Pending');
  const say = useFrameWords();
  return (
    <>
      <main className="ln kt mo" data-no-translate=""><div className="ln-in">
        <Top title={w.taken.title} line={w.taken.line}>{c.hasWithdrawalMethod ? <button type="button" className="ln-btn ln-btn-pink" onClick={() => c.setShowWithdrawModal(true)}>{w.withdraw}</button> : <button type="button" className="ln-btn ln-btn-pink" onClick={() => c.setShowStreamFeeWithdrawModal(true)}>{w.setUp}</button>}<button type="button" className="ln-btn ln-btn-line" onClick={() => c.setShowReportModal(true)}>{w.report}</button></Top>
        {c.paymentsError && c.payments.length > 0 && <p className="wrong" role="alert">{t(c.paymentsError)} {w.some}</p>}
        {waiting ? <div role="status" aria-label={say.loading} style={{ display: 'grid', gap: 20, marginTop: 28 }}><Shape h={150} /><Shape h={420} /></div> : <>
        <Due c={c} />
        <div className="mo-two">
          <section aria-labelledby="mo-tix"><Title id="mo-tix" text={w.streams} /><p className="mo-big">{money(c.totalStreamFees)}</p>{!c.streamFeeEvents.length ? <p className="hm-quiet">{w.streamsNone}</p> : <ul className="few">{c.streamFeeEvents.map((s) => <li key={s.id}><p><b>{named(s.viewerName)}</b><small>{named(s.eventTitle)}, {fmtDay(s.date, language)}</small></p><strong>{money(s.amount, s.currency)}</strong><span className="kt-state" data-tone={tone(s.status)}>{label(s.status)}</span></li>)}</ul>}</section>
          <section aria-labelledby="mo-gifts"><Title id="mo-gifts" text={w.gifts} /><p className="mo-big">{money(c.totalGiftRevenue)}</p><p className="ln-fine">{w.share}</p>{!c.giftPayments.length ? <p className="hm-quiet">{w.giftsNone}</p> : <ul className="few">{c.giftPayments.map((g) => <li key={g.id}><p><b>{giver(g.customerPhone) === 'Anonymous' ? t('Anonymous') : giver(g.customerPhone)}</b><small>{named(g.eventTitle)}, {fmtDay(g.date, language)}</small>{g.giftMessage && <q>{g.giftMessage}</q>}</p><strong>{money(g.netAmount)}</strong><span className="kt-state" data-tone={tone(g.status)}>{label(g.status)}</span></li>)}</ul>}</section>
        </div>
        <Sums list={sumsOf(c, w, money)} />
        <section aria-labelledby="mo-list"><Title id="mo-list" text={w.history} />
          {c.paymentsError && !c.payments.length ? <Missing say={w.missing} again={w.again} onAgain={() => void c.fetchPayments()} /> : !c.payments.length ? <p className="hm-quiet"><b>{w.none}.</b> {w.noneLine}</p> : <><Lines rows={c.paginatedPayments.map((p) => line(p as never, fmtDay(p.date, language, { short: true }) || p.date))} /><Pages at={c.currentPage} of={c.totalPages} go={c.setCurrentPage} /></>}
        </section>
        <Went c={c} set={c.setActiveTimeFilter as never} /></>}
      </div></main>
      {modals}
    </>
  );
}
