'use client';
/**
 * The payment window of the website, steered by the dashboard's own payment (UnlockModal). It is handed what stands in the light and what may
 * be pressed; every decision about money stays where it was. An answer that did not come is never called a failure and never offers to pay
 * again (docs/PAYMENTS.md, rule 2).
 */
import { useState, type ReactNode } from 'react';
import { useCurrency } from '@/app/context/CurrencyContext';
import { useThemeNow } from '../theme';
import { CARD_ICON, iconForOperator, nameForOperator } from '@/lib/payments/operatorIcons';
import type { PaymentOptions } from '@/lib/payments/types';
import type { PhoneValue } from '@/app/components/phone/InternationalPhoneInput';
import type { PaymentMethodSelection } from '@/app/components/payments/PaymentMethodPicker';
import Dialog from '../Dialog';
import PayWindow, { type PayFace } from './PayWindow';
import { usePayCopy } from './payCopy';

export type PayNowState = {
  step: 'select' | 'processing' | 'success' | 'failed'; failure: 'declined' | 'unknown'; error: string; loading: boolean; refid: string;
  title: string; subtitle?: string; /** In US dollars, as every total of the dashboard, unless {@code from} says otherwise. */ due: number; from?: string; /** A tip: mobile money only, and no donation is asked for on top. */ momoOnly?: boolean; /** What is paid is a gift already, so no gift is asked for on top. */ noMore?: boolean;
  country: string | null; onCountry: (iso2: string) => void; options: PaymentOptions | null; loadingOptions: boolean; supported: boolean;
  method: string; onMethod: (s: PaymentMethodSelection) => void; phone: PhoneValue | null; onPhone: (v: PhoneValue | null) => void;
  /** Starts the payment with this donation, 0 for none. */ pay: (give: number) => void; retry: () => void; close: () => void; held: boolean; children?: ReactNode;
};

export default function PayNow(p: PayNowState) {
  const c = usePayCopy(), { formatPriceIso, currency, setCurrency } = useCurrency(), money = (n: number) => formatPriceIso(n, p.from), night = useThemeNow() === 'dark', [picking, setPicking] = useState(false), [asking, setAsking] = useState(false), [give, setGive] = useState(0), [own, setOwn] = useState('');
  const face: PayFace = p.step === 'failed' ? p.failure : p.step === 'select' ? 'method' : p.step, card = p.method === 'card', ready = card ? !p.momoOnly : !!p.method && !!p.phone?.isValid;
  const methods = [...(p.options?.operators ?? []).map((o) => ({ id: o.id.toLowerCase(), name: nameForOperator(o.name), image: iconForOperator(o.iconKey) })), ...(!p.momoOnly && (!p.options || p.options.supportsCard) ? [{ id: 'card', name: c.cards, image: CARD_ICON }] : [])];
  const choose = (id: string) => { const op = p.options?.operators.find((o) => o.id.toLowerCase() === id); p.onMethod(id === 'card' || !op ? { methodId: 'card', type: 'CARD', operator: null } : { methodId: id, type: 'MOBILE_MONEY', operator: op }); };
  const go = (n: number) => { setGive(n); setAsking(false); p.pay(n); }, mine = parseFloat(own) || 0;
  return (
    <PayWindow face={face} night={night} title={p.title} subtitle={p.subtitle} money={money(p.due + give)} parts={give > 0 ? [{ label: c.payment, money: formatPriceIso(p.due) }, { label: c.donation, money: formatPriceIso(give) }] : []} listedNote={null} currency={currency} onCurrency={(x) => setCurrency(x as typeof currency)} held={p.held}
      country={p.country} onCountry={(iso2) => { p.onCountry(iso2); }} picking={picking} setPicking={setPicking} momoMissing={!p.momoOnly && !p.loadingOptions && !p.supported} methods={methods} method={p.method} onMethod={choose} onPhone={p.onPhone} phoneEnd={p.phone?.digits?.slice(-3) ?? ''} geo={{ blocked: false, cardOnly: false }}
      error={p.error || null} ready={ready} loading={p.loading} asksMore={!p.momoOnly && !p.noMore} onPay={() => (p.momoOnly || p.noMore ? p.pay(0) : setAsking(true))} onRetry={() => { setGive(0); p.retry(); }} onClose={p.close} refid={p.refid || null} cardUrl={null}>
      {asking && (
        <div className="ln" data-over=""><Dialog labelledBy="pay-love" onClose={() => setAsking(false)} closeLabel={c.close}><h2 id="pay-love">{c.love}</h2><p>{c.loveLine}</p><p>{c.stays(formatPriceIso(p.due))}</p>
          <div className="ln-chips" style={{ marginTop: 16 }}>{[5, 10, 25, 50].map((n) => <button key={n} type="button" className="ln-chip" onClick={() => go(n)}>{formatPriceIso(n)}</button>)}</div>
          <label className="fld">{c.ownAmount} (USD)<input type="number" min="0" step="1" inputMode="decimal" value={own} onChange={(e) => setOwn(e.target.value)} /></label>
          <div className="dg-acts">{mine > 0 && <button type="button" className="ln-btn ln-btn-line" onClick={() => go(mine)}>{c.give(formatPriceIso(mine))}</button>}<button type="button" className="ln-btn ln-btn-pink" onClick={() => go(0)}>{c.without}. {c.pay(formatPriceIso(p.due))}</button></div></Dialog></div>
      )}
      {p.children}
    </PayWindow>
  );
}
