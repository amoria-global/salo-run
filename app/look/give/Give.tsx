'use client';
/**
 * Giving: four jars, a coin falls into the one somebody chooses. The payment itself is the one of the whole dashboard. One gift is written down
 * once and kept, so paying again after a refusal never makes a second one; an answer that did not come is never called a failure and never
 * offers to pay again (docs/PAYMENTS.md, rule 2).
 */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { PhoneValue } from '@/app/components/phone/InternationalPhoneInput';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useDashboardAuth } from '@/app/providers/AuthProvider';
import { createPublicDonation, getDonationTiers, initiateDonationPayment, pollDonationStatus } from '@/lib/donationApi';
import { cardReturnUrl, goToCardPage } from '@/lib/payments/cardPage';
import { usePaymentCountry } from '@/lib/payments/usePaymentCountry';
import { usePaymentOptions } from '@/lib/payments/usePaymentOptions';
import { Top } from '../kit';
import { Pen, named } from '../parts';
import { costsOf, useCosts } from '../pay/costs';
import PayNow from '../pay/PayNow';
import type { Role } from '../rooms';
import { CAUSES, CAUSE_NOTE, useGiveWords, type Cause } from './words';
import './give.css';

/** The sums the team set are in Rwandan francs. In another money they become round numbers near them, never the same digits. */
export function sumsIn(tiers: number[], code: string, rwfRate: number, rate: number): number[] {
  if (code === 'RWF' || !rwfRate) return tiers;
  return [...new Set(tiers.map((n) => { const x = (n / rwfRate) * rate, p = 10 ** Math.floor(Math.log10(x)); return Math.max(0.5, Math.round((x / p) * 2) / 2 * p); }))].map((n) => Math.round(n * 100) / 100);
}

export default function Give({ role }: { role: Role }) {
  const w = useGiveWords(), { user } = useDashboardAuth(), { currency, currencies, formatPriceIso, isRateLive } = useCurrency();
  // Without a rate a sum in francs must never be shown with another sign on it: a thousand francs are not a thousand dollars.
  const known = currency === 'RWF' || (isRateLive('RWF') && (currency === 'USD' || isRateLive(currency))), code = known ? currency : 'RWF', rateOf = (c: string) => (c === 'USD' ? 1 : currencies.find((x) => x.code === c)?.rate ?? 0);
  const [tiers, setTiers] = useState([1000, 2000, 5000, 10000]), [cause, setCause] = useState<Cause>('family'), [pick, setPick] = useState<number | null>(null), [own, setOwn] = useState(''), [hide, setHide] = useState(false), [name, setName] = useState(''), [email, setEmail] = useState(''), [note, setNote] = useState('');
  // What is paid is settled when the window opens: another currency chosen in there changes how it reads, never what it is.
  const [open, setOpen] = useState<{ n: number; code: string; money: string } | null>(null), [step, setStep] = useState<'select' | 'processing' | 'success' | 'failed'>('select'), [failure, setFailure] = useState<'declined' | 'unknown'>('unknown'), [error, setError] = useState(''), [refid, setRefid] = useState(''), [done, setDone] = useState<string | null>(null);
  const [method, setMethod] = useState<{ id: string; type: 'MOBILE_MONEY' | 'CARD'; provider: string }>({ id: '', type: 'MOBILE_MONEY', provider: '' }), [phone, setPhone] = useState<PhoneValue | null>(null), { country, setCountry } = usePaymentCountry(), { options, loading, supported } = usePaymentOptions(country);
  const share = useCosts(), [cover, setCover] = useState(false);
  const stop = useRef<(() => void) | null>(null), busy = useRef(false), gift = useRef<{ id: string; of: string } | null>(null);

  useEffect(() => () => stop.current?.(), []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (user) { setName(named(`${user.firstName ?? ''} ${user.lastName ?? ''}`)); setEmail(user.email ?? ''); } }, [user]);
  useEffect(() => { let on = true; void getDonationTiers().then((r) => { if (on && r.data?.baseCurrency === 'RWF' && r.data.tiers?.length) setTiers(r.data.tiers.map((t) => t.amount)); }); return () => { on = false; }; }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setPick(null); setOwn(''); }, [code]);

  const typed = Number(own.replace(',', '.')), mine = Number.isFinite(typed) && typed > 0 ? Math.round(typed * (code === 'RWF' ? 1 : 100)) / (code === 'RWF' ? 1 : 100) : 0, sum = own ? mine : pick ?? 0, extra = cover ? costsOf(sum, share, code) : 0, money = formatPriceIso(sum + extra, code), whole = hide || (!!name.trim() && /\S+@\S+\.\S+/.test(email));
  const fail = (kind: 'declined' | 'unknown', say = '') => { busy.current = false; setFailure(kind); setError(say); setStep('failed'); };
  const pay = async () => {
    const card = method.type === 'CARD';
    if (busy.current || !open || (!card && !phone?.isValid)) return;
    busy.current = true; setError(''); setStep('processing');
    const of = JSON.stringify([open.n, open.code, cause, hide, name, email, note]);
    try {
      if (gift.current?.of !== of) {
        const made = await createPublicDonation({ amount: String(open.n), currencyCode: open.code, donorName: hide ? undefined : name.trim(), donorEmail: hide ? undefined : email.trim(), message: note.trim() || `${CAUSE_NOTE[cause]} donation` });
        // Nothing was charged yet: writing a gift down moves no money.
        if (!made.success || !made.data) return fail('declined', made.error ?? '');
        gift.current = { id: made.data.id, of };
      }
      const r = await initiateDonationPayment({ donationId: gift.current.id, phone: card ? undefined : phone?.digits || undefined, telecomProvider: card ? undefined : method.provider || undefined, paymentMethod: method.type, redirectUrl: card ? cardReturnUrl() : undefined, country: country || undefined });
      if (!r.success || !r.data) return fail(r.ambiguous ? 'unknown' : 'declined', r.ambiguous ? '' : r.error ?? '');
      setRefid(r.data.refid);
      if (card && r.data.paymentUrl && goToCardPage({ refid: r.data.refid, paymentUrl: r.data.paymentUrl, kind: 'donation' })) return;
      stop.current = pollDonationStatus(r.data.refid, { onSuccess: () => { busy.current = false; gift.current = null; setStep('success'); window.setTimeout(() => { setDone(open.money); setOpen(null); }, 2200); }, onFailure: () => fail('declined'), onError: () => fail('unknown') }, 5000, 60, card ? 180_000 : 0);
    } catch { fail('unknown'); /* the request may have arrived before the connection broke */ }
  };
  const fresh = () => { stop.current?.(); busy.current = false; setStep('select'); setError(''); setRefid(''); };

  if (done) return (
    <main className="ln kt gv" data-no-translate=""><div className="ln-in gv-done"><Jar full /><div><h1><Pen text={w.thanks} /></h1><p>{w.thanksLine(done)}</p><div className="ln-acts"><button type="button" className="ln-btn ln-btn-pink" onClick={() => { setDone(null); setPick(null); setOwn(''); setNote(''); fresh(); }}>{w.again}</button><Link className="ln-btn ln-btn-line" href={role === 'photographer' ? '/user/photographer/dashboard' : `/user/${role}/home`}>{w.home}</Link></div></div></div></main>
  );
  return (
    <main className="ln kt gv" data-no-translate="">
      <div className="ln-in">
        <Top title={w.title} line={w.line} />
        <form onSubmit={(e) => { e.preventDefault(); if (sum && whole) { fresh(); setOpen({ n: Math.round((sum + extra) * 100) / 100, code, money }); } }}>
          <fieldset><legend className="ln-hear">{w.where}</legend><div className="gv-jars">{CAUSES.map((c) => <label key={c}><input type="radio" name="cause" checked={cause === c} onChange={() => setCause(c)} /><Jar label={w.causes[c][0]} on={cause === c} drop={cause === c && sum > 0 ? sum : 0} /><small>{w.causes[c][1]}</small></label>)}</div></fieldset>
          <div className="gv-two">
            <fieldset><legend>{w.much}</legend>{!known && <p>{w.noRate}</p>}
              <div className="ln-chips">{sumsIn(tiers, code, rateOf('RWF'), rateOf(code)).map((n) => <button key={n} type="button" className="ln-chip" aria-pressed={!own && pick === n} onClick={() => { setPick(n); setOwn(''); }}>{formatPriceIso(n, code)}</button>)}</div>
              <label className="fld">{w.own(code)}<input inputMode="decimal" autoComplete="off" value={own} onChange={(e) => setOwn(e.target.value)} /></label>{share > 0 && <label className="gv-hide"><input type="checkbox" checked={cover} onChange={(e) => setCover(e.target.checked)} />{w.cover(Math.round(share * 100))}</label>}</fieldset>
            <div>
              <label className="gv-hide"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />{w.hide}</label>
              {!hide && <div className="kt-two"><label className="fld">{w.name}<input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label><label className="fld">{w.email}<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label></div>}
              <label className="fld">{w.note}<textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></label>
            </div>
          </div>
          {!whole && <p className="wrong" role="status">{w.mail}</p>}
          <button type="submit" className="ln-btn ln-btn-pink gv-go" disabled={!sum || !whole}>{sum ? w.give(money) : w.choose}</button>
        </form>
      </div>
      {open && <PayNow step={step} failure={failure} error={error} loading={step === 'processing'} refid={refid} title={w.pay} subtitle={w.causes[cause][0]} due={open.n} from={open.code} noMore held={false} country={country} onCountry={(iso2) => { setCountry(iso2); setMethod({ id: '', type: 'MOBILE_MONEY', provider: '' }); }} options={options} loadingOptions={loading} supported={supported}
        method={method.id} onMethod={(m) => setMethod({ id: m.methodId, type: m.type, provider: m.operator?.id ?? '' })} phone={phone} onPhone={(v) => { setPhone(v); setError(''); }} pay={() => void pay()} retry={fresh} close={() => { stop.current?.(); if (step === 'success') setDone(open.money); setOpen(null); }} />}
    </main>
  );
}

/** A jar of glass with a paper label. The coins at the bottom are a picture, never a number of what others gave. */
function Jar({ label, on = false, drop = 0, full = false }: { label?: string; on?: boolean; drop?: number; full?: boolean }) {
  return <span className="jar" data-on={on || full || undefined} aria-hidden={full || undefined}><i className="jar-lid" /><i className="jar-glass">{Array.from({ length: full ? 17 : 6 }, (_, i) => <i key={i} className="coin" style={{ '--i': i } as React.CSSProperties} />)}{drop > 0 && <i key={drop} className="coin coin-new" />}</i>{label && <b>{label}</b>}</span>;
}
