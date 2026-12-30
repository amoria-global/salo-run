'use client';
/** Small things every page of the look uses. */
import { useEffect, useState, type ReactNode } from 'react';
import { useCurrency } from '@/app/context/CurrencyContext';

const SIGNS = {
  down: 'm6 9.5 6 6 6-6', right: 'M5 12h14M13 6l6 6-6 6', left: 'M19 12H5M11 6l-6 6 6 6', plus: 'M12 5v14M5 12h14', cross: 'M6 6l12 12M18 6 6 18', check: 'm5 12.5 4.5 4.5L19 7.5', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
  up: 'M12 19V5M5.5 11.5 12 5l6.5 6.5', money: 'M3 7h18v11H3zM12 9.8a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4M6.5 12.5h.01M17.5 12.5h.01', gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 6 7 4.6S9.6 2.8 12 7c2.4-4.2 5-3.8 5-2.4S15 7 12 7', play: 'M8 5v14l11-7z', bell: 'M6 10a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7M10 20a2 2 0 0 0 4 0', chat: 'M4 5h16v11H11l-5 4v-4H4z', camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', live: 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', photo: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15.5 9.5h.01', calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', menu: 'M4 8h16M4 16h16', book: 'M12 6c-2-1.6-5-2-8-2v14c3 0 6 .4 8 2 2-1.6 5-2 8-2V4c-3 0-6 .4-8 2zM12 6v14', clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v4l3 2', pin: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.800 7 11 7 11zM12 8a2.300 2.300 0 1 0 0 4.600 2.300 2.300 0 0 0 0-4.600', help: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9.700 9.700a2.400 2.400 0 1 1 3.500 2.200c-.8.4-1.200.9-1.200 1.700M12 16.600v.01', pen: 'M5 19l1-4L16 5l3 3L9 18z', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', people: 'M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 19a6 6 0 0 1 12 0M16 5.500a3 3 0 0 1 0 5.500M18 14a6 6 0 0 1 3 5',
} as const;
export type SignName = keyof typeof SIGNS;
export const Sign = ({ name, size = 20 }: { name: SignName; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={SIGNS[name]} /></svg>
);

/** A line with one or two words by hand: "Your best {days}". Read aloud it is one plain sentence. */
export function Pen({ text, brand = true }: { text: string; brand?: boolean }) {
  return <>{text.split(/(\{[^}]+\})/).map((x, i) => (x.startsWith('{') ? <em key={i} className={`ln-ink${brand ? ' ln-ink-grad' : ''}`}>{x.slice(1, -1)}</em> : x))}</>;
}

/** A sum in the money the person reads in. */
export function Sum({ amount, from }: { amount: number; from?: string }) {
  const { priceParts } = useCurrency(), p = priceParts(amount, from);
  return <span className="lk-sum">{p.tight ? `${p.prefix}${p.text}` : <><small>{p.prefix}</small> {p.text}</>}</span>;
}

/** Shapes of what is coming, in the place where it will be. */
export const Shape = ({ h, w = '100%', r = 10 }: { h: number | string; w?: number | string; r?: number }) => <span className="lk-shape" style={{ height: h, width: w, borderRadius: r }} aria-hidden="true" />;

/** Something could not be fetched. It says so in its own place and leaves the rest of the page alone. */
export const Missing = ({ say, again, onAgain }: { say: ReactNode; again: string; onAgain: () => void }) => (
  <p className="lk-missing" role="alert">{say} <button type="button" className="ln-text" onClick={onAgain}>{again}</button></p>
);

/** The hour is the visitor's own, so it is known a moment after the page. */
export function useHour(): number | null {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => { setH(new Date().getHours()); }, []);
  return h;
}

/** Names begin with a capital letter, whatever was typed. */
export const named = (s?: string | null) => (s ?? '').trim().replace(/(^|[\s(-]|['’](?=\p{L}{2}))(\p{Ll})/gu, (_, a: string, b: string) => a + b.toUpperCase());

/** In the money it was priced in, with its three letters, so a price is never taken for another money. */
export const priced = (n: number | null, code: string | null, lang: string) => (n == null || !code ? '' : `${code} ${new Intl.NumberFormat(lang, { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }).format(n)}`);
