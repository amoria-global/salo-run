'use client';
/**
 * A tip after a review. It is paid like everything else, through the server's own route for tips, and the whole of it goes to the photographer.
 * This step was switched off while it only wrote a tip down without charging anybody; here nothing is thanked for before the money arrived.
 * An answer that did not come is never called a failure and never offers to pay again (docs/PAYMENTS.md, rule 2).
 */
import { useEffect, useRef, useState } from 'react';
import type { PhoneValue } from '@/app/components/phone/InternationalPhoneInput';
import { useCurrency } from '@/app/context/CurrencyContext';
import { usePaymentCountry } from '@/lib/payments/usePaymentCountry';
import { usePaymentOptions } from '@/lib/payments/usePaymentOptions';
import { getTelecomProvider, initiateTipPayment, pollPaymentStatus } from '@/lib/xentripay';
import Dialog from '../Dialog';
import { useKitWords } from '../kit';
import { costsOf, useCosts } from '../pay/costs';
import PayNow from '../pay/PayNow';
import { usePeopleWords } from './words';

/** Round sums in the money the person reads in. */
export function tipSums(code: string, rate: number): number[] {
  if (code === 'RWF') return [2000, 5000, 10000, 20000];
  return [2, 5, 10, 20].map((n) => { const x = n * rate, p = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.max(1, Math.round(x / p) * p); });
}

export default function Tip({ eventId, name, onDone }: { eventId: string; name: string; /** {@code paid}: the money arrived. */ onDone: (paid: boolean) => void }) {
  const w = usePeopleWords(), t = w.tip, k = useKitWords(), { currency, currencies, formatPriceIso, isRateLive } = useCurrency(), info = currencies.find((c) => c.code === currency), known = currency === 'USD' || isRateLive(currency), code = known ? currency : 'RWF';
  const [sum, setSum] = useState<{ n: number; code: string } | null>(null), [own, setOwn] = useState(''), [step, setStep] = useState<'select' | 'processing' | 'success' | 'failed'>('select'), [failure, setFailure] = useState<'declined' | 'unknown'>('unknown'), [error, setError] = useState(''), [refid, setRefid] = useState(''), [method, setMethod] = useState(''), [phone, setPhone] = useState<PhoneValue | null>(null);
  const { country, setCountry } = usePaymentCountry(), { options, loading, supported } = usePaymentOptions(country), stop = useRef<(() => void) | null>(null), busy = useRef(false), share = useCosts(), [cover, setCover] = useState(false), extra = sum && cover ? costsOf(sum.n, share, sum.code) : 0;
  useEffect(() => () => stop.current?.(), []);
  const typed = Number(own.replace(',', '.')), places = 10 ** (code === 'RWF' ? 0 : info?.decimals ?? 2), mine = Number.isFinite(typed) && typed > 0 ? Math.round(typed * places) / places : 0;
  const fail = (kind: 'declined' | 'unknown', say: string) => { busy.current = false; setFailure(kind); setError(say); setStep('failed'); };
  const pay = async () => {
    if (busy.current || !sum || !phone?.isValid) return;
    busy.current = true; setError(''); setStep('processing');
    try {
      const r = await initiateTipPayment(eventId, sum.n, sum.code, phone.digits ?? '', getTelecomProvider(method), extra || undefined, country ?? undefined);
      if (!r.success || !r.data) return fail(r.ambiguous ? 'unknown' : 'declined', r.error || '');
      setRefid(r.data.refid);
      stop.current = pollPaymentStatus(r.data.refid, { onSuccess: () => { busy.current = false; setStep('success'); window.setTimeout(() => onDone(true), 2600); }, onFailure: () => fail('declined', ''), onError: () => fail('unknown', '') });
    } catch { fail('unknown', ''); /* the request may have arrived before the connection broke */ }
  };
  if (!sum) return (
    <Dialog labelledBy="tip-t" onClose={() => onDone(false)} closeLabel={k.close}><h2 id="tip-t">{t.title(name)}</h2><p>{t.line}</p>
      <div className="ln-chips" style={{ marginTop: 16 }}>{tipSums(code, info?.rate ?? 1).map((n) => <button key={n} type="button" className="ln-chip" onClick={() => setSum({ n, code })}>{formatPriceIso(n, code)}</button>)}</div>
      <label className="fld">{t.own(code)}<input inputMode="decimal" autoComplete="off" value={own} onChange={(e) => setOwn(e.target.value)} /></label>
      {share > 0 && <label className="gv-hide"><input type="checkbox" checked={cover} onChange={(e) => setCover(e.target.checked)} />{t.cover(Math.round(share * 100))}</label>}
      <div className="dg-acts">{mine > 0 && <button type="button" className="ln-btn ln-btn-pink" onClick={() => setSum({ n: mine, code })}>{t.go(formatPriceIso(mine, code))}</button>}<button type="button" className="ln-btn ln-btn-line" onClick={() => onDone(false)}>{t.no}</button></div></Dialog>
  );
  return (
    <PayNow step={step} failure={failure} error={error} loading={step === 'processing'} refid={refid} title={t.pay(name)} due={sum.n + extra} from={sum.code} held={false} momoOnly country={country} onCountry={(iso2) => { setCountry(iso2); setMethod(''); }} options={options} loadingOptions={loading} supported={supported}
      method={method} onMethod={(m) => setMethod(m.methodId)} phone={phone} onPhone={(v) => { setPhone(v); setError(''); }} pay={() => void pay()} retry={() => { setStep('select'); setError(''); setRefid(''); }} close={() => { stop.current?.(); onDone(step === 'success'); }} />
  );
}
