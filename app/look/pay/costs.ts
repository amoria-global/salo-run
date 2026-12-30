'use client';
/** A giver may add what the payment service costs, so the whole gift arrives. Offered only where the server names a share for it. */
import { useEffect, useState } from 'react';
import { getApiUrl } from '@/lib/api';

export function useCosts(): number {
  const [share, setShare] = useState(0);
  useEffect(() => {
    let on = true;
    fetch(`${getApiUrl()}/api/remote/public/money-rules`).then((r) => (r.ok ? r.json() : null)).then((b) => { const n = Number(b?.data?.coverCosts); if (on && b?.action === 1 && b.data?.on && n > 0 && n < 0.2) setShare(n); }).catch(() => { /* then nothing is offered */ });
    return () => { on = false; };
  }, []);
  return share;
}
/** Rounded up to what the money can be paid in: whole francs, cents elsewhere. */
export const costsOf = (sum: number, share: number, code: string) => { const p = code === 'RWF' ? 1 : 100; return Math.ceil(Math.round(sum * share * p * 1000) / 1000) / p; };
