'use client';
import React from 'react';
import { PayCard } from './PayCard';
import { usePayCopy } from './payCopy';
import './pay.css';

export interface ChooserMethod {
  /** Selection id, untouched: "card" or the lowercased operator id ("mtn", "airtel", "mpesa", ...). */
  id: string; name: string; image: string; disabled?: boolean;
  /** Short note under the name when disabled (e.g. "Unavailable"). */
  disabledNote?: string;
}

const generic = (e: React.SyntheticEvent<HTMLImageElement>) => { const i = e.currentTarget; if (i.dataset.fallback) return; i.dataset.fallback = '1'; i.src = '/mobile-money.svg'; };

/**
 * How to pay. Every payment surface shows the same two choices, mobile money and cards; the networks of the buyer's country stand open
 * under the first, so paying takes one tap less than it did. The ids handed to onSelect are the ones the backend payload is made of.
 */
export const PaymentMethodChooser: React.FC<{
  methods: ChooserMethod[]; selectedId: string | null; onSelect: (id: string) => void; /** Match the host surface. */ tone?: 'light' | 'dark';
  /** Kept for the pages that pass it; every surface now marks the choice the same way. */ accent?: string; /** Lock everything while a payment is in flight. */ disabled?: boolean;
}> = ({ methods, selectedId, onSelect, tone = 'light', disabled = false }) => {
  const c = usePayCopy(), networks = methods.filter((m) => m.id !== 'card'), card = methods.find((m) => m.id === 'card');
  if (!methods.length) return <p className="ckp ckp-soft" data-tone={tone}>{c.none}</p>;
  const choice = (m: ChooserMethod, name: string, note?: string) => {
    const off = disabled || !!m.disabled;
    return (
      <label key={m.id} className="ckp-way" data-off={off || undefined}>
        <input type="radio" name="pay-with" checked={selectedId === m.id} disabled={off} onChange={() => onSelect(m.id)} />
        {m.id === 'card'
          ? <span className="ckp-cards" aria-hidden="true"><i><PayCard way="visa" /></i><i><PayCard way="mastercard" /></i></span>
          // eslint-disable-next-line @next/next/no-img-element
          : <span className="ckp-logo" aria-hidden="true"><img src={m.image} alt="" onError={generic} /></span>}
        <span className="ckp-say"><b>{name}</b>{(m.disabled || note) && <small>{m.disabled ? m.disabledNote ?? c.off : note}</small>}</span>
      </label>
    );
  };
  return (
    <div className="ckp" data-tone={tone} role="radiogroup" aria-label={c.how}>
      {networks.length > 0 && <><p className="ckp-name">{c.momo}</p><div className="ckp-ways">{networks.map((m) => choice(m, m.name))}</div></>}
      {card && <>{networks.length > 0 && <p className="ckp-name">{c.card}</p>}<div className="ckp-ways" data-one="">{choice(card, c.cards)}</div></>}
    </div>
  );
};
