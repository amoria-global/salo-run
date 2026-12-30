'use client';
/** What a photographer keeps of each sale, as stairs: every step is a share, and one stands on it. The numbers and words are those of lib/referral and useReferralCopy. */
import Link from 'next/link';
import type { CSSProperties } from 'react';
import InviteShare from '@/app/components/referral/InviteShare';
import { HowItCountsCard } from '@/app/components/referral/HowReferralsCount';
import ReferralList from '@/app/components/referral/ReferralList';
import { useReferralStats } from '@/app/components/referral/useReferralStats';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useReferralCopy } from '@/app/lib/useReferralCopy';
import { exampleSale, extraOnSale, progressPct, targetOf, tiers } from '@/app/lib/referral';
import { useLanguage } from '@/app/context/LanguageContext';
import { Missing, Pen, Shape, Sign } from '../parts';
import './team.css';

const W = { en: { keep: 'You {keep}', of: 'of every sale of your photos', invite: 'Bring a {photographer}', who: 'Who you {brought}', steps: 'Every step gives you {more}', here: 'You are here' }, fr: { keep: 'Vous {gardez}', of: 'de chaque vente de vos photos', invite: 'Invitez un {photographe}', who: 'Ceux que vous avez {invités}', steps: 'Chaque marche rapporte {plus}', here: 'Vous êtes ici' }, es: { keep: 'Te {quedas}', of: 'de cada venta de tus fotos', invite: 'Invita a un {fotógrafo}', who: 'A quién {trajiste}', steps: 'Cada escalón te da {más}', here: 'Estás aquí' } };
export const STEP_WORDS = W;

export default function Steps() {
  const { language } = useLanguage(), w = W[language], rt = useReferralCopy(), { currency, formatPriceIso } = useCurrency(), [state, reload] = useReferralStats();
  if (state.status !== 'ready') return <main className="ln kt"><div className="ln-in">{state.status === 'loading' ? <div role="status"><Shape h={120} w="min(420px, 100%)" /><br /><br /><Shape h={300} /></div> : <Missing say={rt('loadError')} again={rt('retry')} onAgain={reload} />}</div></main>;
  const s = state.data, max = s.maxRate || s.qualifying >= s.cap, target = targetOf(s.qualifying), more = Math.max(0, target - s.qualifying), sale = exampleSale(currency), extra = extraOnSale(s.sharePercent, s.nextSharePercent, sale), rows = tiers(s.qualifying), pct = progressPct(s.qualifying);
  return (
    <main className="ln kt" data-no-translate=""><div className="ln-in">
      <header className="kt-top"><div><h1 className="st-rate"><Pen text={w.keep} /> <b>{s.sharePercent}%</b></h1><p>{w.of}</p></div></header>
      {max ? <p className="kt-good">{rt('maxTitle')}</p> : <div className="rc-left"><span className="stub-ring" style={{ '--p': pct / 100 } as CSSProperties} role="img" aria-label={rt('progressQualified', { n: s.qualifying, target })}><b data-plain="">{s.qualifying}/{target}</b></span><div><p><b>{rt('moreReferralsUnlock', { more, rate: s.nextSharePercent ?? 90 })}</b></p>{extra != null && <p className="ln-fine">{rt('moneyExample', { amount: formatPriceIso(extra, currency), sale: formatPriceIso(sale, currency) })}</p>}</div></div>}
      <section aria-labelledby="st-s"><header className="hm-head"><h2 id="st-s"><Pen text={w.steps} brand={false} /></h2></header>
        <ol className="stairs">{rows.map((r) => ({ ...r, state: r.state === 'max' ? (max ? 'current' : 'locked') : r.state })).map((t, i) => <li key={t.share} data-state={t.state} style={{ '--i': i } as CSSProperties} aria-current={t.state === 'current' ? 'step' : undefined}>{t.state === 'current' && <em>{w.here}</em>}<div><b>{t.share}%</b><span>{t.share === 90 ? rt('tierExact', { n: 40 }) : rt('tierRange', { from: t.from, to: t.to })}</span>{t.state === 'done' && <Sign name="check" size={22} />}{t.state === 'locked' && <Sign name="lock" size={19} />}</div></li>)}</ol></section>
      {!max && <section aria-labelledby="st-i"><header className="hm-head"><h2 id="st-i"><Pen text={w.invite} brand={false} /></h2></header><div className="tm st-invite"><InviteShare code={s.code} link={s.link} /></div><p className="ln-fine">{rt('pendingCount', { n: s.pending })}. {rt('reviewCount', { n: s.underReview })}.</p></section>}
      <section className="tm"><HowItCountsCard minUsd={s.minQualifyingUsd} /></section>
      <section aria-labelledby="st-w"><header className="hm-head"><h2 id="st-w"><Pen text={w.who} brand={false} /></h2></header><div className="tm"><ReferralList rows={s.referrals} /></div></section>
      <p style={{ marginTop: 26 }}><a className="ln-text" href="https://connekyt.com/referral-program" target="_blank" rel="noopener noreferrer">{rt('programRules')}</a> <Link className="ln-text" style={{ marginLeft: 20 }} href="/user/photographer/transaction">{rt('viewSaleEarnings')}</Link></p>
    </div></main>
  );
}
