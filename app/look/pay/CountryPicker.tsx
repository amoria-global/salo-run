'use client';
import React, { useMemo, useState } from 'react';
import { SUPPORTED_COUNTRIES } from '@/lib/payments/supportedCountries';
import { Flag } from './Flag';
import { usePayCopy } from './payCopy';
import './pay.css';

/**
 * The countries people can pay from, with a search. Stands inside the window that asks: the payment window when the country could not be
 * found or somebody changes it, and PaymentMethodPicker. The list itself comes from the backend's coverage.
 */
export const CountryPicker: React.FC<{
  value: string | null; onChange: (iso2: string) => void; title?: string; hint?: string; /** The window around it is dark. */ dark?: boolean;
}> = ({ value, onChange, title, hint, dark = false }) => {
  const [query, setQuery] = useState(''), c = usePayCopy();
  const found = useMemo(() => { const q = query.trim().toLowerCase(); return q ? SUPPORTED_COUNTRIES.filter((x) => x.name.toLowerCase().includes(q) || x.iso2.toLowerCase().includes(q) || x.dialCode.includes(q)) : SUPPORTED_COUNTRIES; }, [query]);
  return (
    <div className="ckp" data-tone={dark ? 'dark' : 'light'}>
      {title && <h3>{title}</h3>}{hint && <p className="ckp-soft">{hint}</p>}
      <input className="ckp-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={c.searchCountry} aria-label={c.searchCountry} />
      <ul className="ckp-countries">
        {found.map((x) => <li key={x.iso2}><button type="button" aria-pressed={value?.toUpperCase() === x.iso2} onClick={() => onChange(x.iso2)}><Flag iso2={x.iso2} /><b>{x.name}</b><span>{x.dialCode}</span></button></li>)}
        {!found.length && <li className="ckp-soft">{c.noCountry}</li>}
      </ul>
    </div>
  );
};
