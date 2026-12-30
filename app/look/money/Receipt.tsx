'use client';
/** One payment, as the paper it is: a receipt that is stamped when it is paid. The figures and steps are those of usePaymentDetail. */
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { CSSProperties, ReactNode } from 'react';
import { getEscrowStatusLabel, getStatusLabel, type PaymentDetailController } from '@/app/components/payments/usePaymentDetail';
import PayNowModal from '@/app/components/UnlockModal';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useLanguage } from '@/app/context/LanguageContext';
import { Missing, Pen, Shape, Sign, named } from '../parts';
import { useMoneyWords } from './words';
import '../kit.css';
import './money.css';

const human = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace(/_/g, ' ') : '');

export default function Receipt({ ctl: c }: { ctl: PaymentDetailController }) {
  const w = useMoneyWords(), { formatPriceIso: money } = useCurrency(), o = w.one, { t, language } = useLanguage(), p = c.payment, back = (usePathname() ?? '').replace(/\/[^/]+\/?$/, '');
  if (!p) return <main className="ln kt" data-no-translate=""><div className="ln-in"><Link href={back} className="ln-text"><Sign name="left" size={18} />{o.back}</Link>{c.loading ? <div role="status"><Shape h={460} w="min(420px, 100%)" /></div> : <Missing say={<>{o.gone} {c.error && t(c.error)}</>} again={w.again} onAgain={() => void c.fetchPayment()} />}</div></main>;
  const day = (s?: string | null) => { const d = s ? new Date(s) : null; return d && !Number.isNaN(+d) ? d.toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
  const part = Math.max(0, Math.min(100, Number(c.paymentProgress) || 0)), left = Math.max(c.remainingBalance, 0), late = !c.isPaid && !!p.dueDate && new Date(p.dueDate) < new Date(), own = p.currencyAbbreviation && p.currencyAbbreviation !== 'USD';
  const lines: [string, ReactNode][] = [[o.what, t(human(p.paymentType))], ...(p.photographerName ? [[o.by, named(p.photographerName)] as [string, ReactNode]] : []), [o.made, day(p.createdAt)], ...(p.dueDate ? [[o.due, <>{day(p.dueDate)}{late && <em>{o.late}</em>}</>] as [string, ReactNode]] : []), [o.number, `INV-${String(p.id).substring(0, 8).toUpperCase()}`]];
  return (
    <main className="ln kt" data-no-translate=""><div className="ln-in">
      <Link href={back} className="ln-text"><Sign name="left" size={18} />{o.back}</Link>
      <div className="rc-room">
        <article className="rc" data-paid={c.isPaid || undefined} data-mark={c.shouldHighlight || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <header><img src="/logo-192.png" alt="" width={52} height={52} /><b>Connekyt</b></header><h1>{named(p.eventTitle)}</h1>
          <dl>{lines.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <dl className="rc-sum"><div><dt>{o.total}</dt><dd>{money(p.amountInUsd)}</dd></div><div><dt>{o.paid}</dt><dd>{money(p.paidAmountInUsd)}</dd></div>{left > 0 && <div><dt>{o.left}</dt><dd>{money(left)}</dd></div>}{own && <div><dt>{o.cur}</dt><dd>{`${p.currencyAbbreviation} ${Number(p.amount).toLocaleString('en-US')}`}</dd></div>}</dl>
          <p className="rc-thanks">{o.thanks}</p>{c.isPaid && <span className="rc-stamp" role="img" aria-label={o.stamp}>{o.stamp}</span>}
        </article>
        <div className="rc-say">
          <p className="kt-state" data-tone={c.isPaid ? 'good' : p.status?.toUpperCase() === 'FAILED' ? 'bad' : 'wait'}>{t(getStatusLabel(p.status))}</p>
          {!c.isPaid && <div className="rc-left"><span className="stub-ring" style={{ '--p': part / 100 } as CSSProperties} role="img" aria-label={`${Math.round(part)}%`}><b>{Math.round(part)}</b></span><div><h2>{o.open}</h2><strong>{money(left)}</strong></div></div>}
          <div className="ln-acts">{c.canPay && <button type="button" className="ln-btn ln-btn-pink" onClick={c.handlePayNow}>{w.paid.pay}</button>}<button type="button" className="ln-btn ln-btn-line" onClick={c.handleDownloadReceipt}>{w.receipt}</button>{p.eventId && <Link className="ln-text" href={`${back.replace(/\/payments$/, '')}/events/${p.eventId}`}>{o.event}</Link>}</div>
          {c.isBooking && !!p.escrowPercentage && (
            <section><h2 className="kt-h"><Pen text={o.safe} brand={false} /></h2><p>{o.safeLine(p.escrowPercentage)}</p>
              <dl className="kt-facts"><div><dt>{o.kept}</dt><dd>{money(p.heldAmountInUsd)}</dd></div><div><dt>{o.given}</dt><dd>{money(p.releasedAmountInUsd)}</dd></div>{c.has7030Split && <><div><dt>{o.now}</dt><dd>{money(p.withdrawableAmountInUsd)}<small>{c.withdrawablePercent.toFixed(0)}%</small></dd></div><div><dt>{o.later}</dt><dd>{money(p.deliveryHeldAmountInUsd)}<small>{c.deliveryHeldPercent.toFixed(0)}%</small></dd></div></>}</dl>
              <p className="ln-fine">{t(getEscrowStatusLabel(p.escrowStatus || ''))}. {c.has7030Split && (p.deliveryHeldReleased ? o.laterDone : o.laterWait)} {p.eventCompletionStatus && `${o.event}: ${t(p.eventCompletionStatus === 'COMPLETED' ? 'Completed' : human(p.eventCompletionStatus))}.`}</p></section>
          )}
        </div>
      </div>
      <PayNowModal isOpen={c.showPayNowModal} onClose={() => c.setShowPayNowModal(false)} payment={c.payNowPayment} onPaymentSuccess={() => { c.setShowPayNowModal(false); void c.fetchPayment(); }} />
    </div></main>
  );
}
