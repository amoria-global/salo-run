'use client';
/** The contract of a booking, as the server gives it. Who may read, sign or pay is decided there; here it is only shown. */
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';
import { useAsk } from '../ask';

export type Party = 'CLIENT' | 'PHOTOGRAPHER';
export type Lang = 'en' | 'fr' | 'es';
export type Hand = { party: Party; name: string; signedAt: string; portfolioOk?: boolean | null };
export type Deal = { id: string; number: string; status: 'OPEN' | 'SIGNED' | 'VOID'; required: boolean; party: Party; myName: string; eventId: string; eventTitle: string; sha256: string; text: Record<Lang, string>; signatures: Hand[]; canSign: boolean; portfolioOk?: boolean | null };
export type NoDeal = { status: 'NONE' | 'WAITING_FOR_ANSWER'; required: boolean };
export const isDeal = (d: Deal | NoDeal | null | undefined): d is Deal => !!d && 'text' in d;

/** Older servers do not know contracts, and a shared workspace may not see them. Both simply mean: nothing to show. */
export function useDealOf(eventId: string | null): Deal | NoDeal | null {
  const [a] = useAsk<Deal | NoDeal>(eventId ? `/api/remote/contracts/event/${eventId}` : null);
  return a.state === 'here' ? a.data : null;
}
/** The first payment is still shut: the photographer has not answered, or a signature is missing. */
export const isShut = (d: Deal | NoDeal | null) => !!d && d.required && (isDeal(d) ? d.status === 'OPEN' : d.status === 'WAITING_FOR_ANSWER');

type Bill = { paymentType?: string | null; eventId?: string | null; paidAmount?: number | null };
/**
 * What can be paid now. The server lists the first payment of a booking from the day it is asked for, also while a signature is missing, and
 * "Pay now" stood above "You both sign first". Asked only for bookings nobody has paid anything for; without an answer the bill stays.
 */
export async function payableNow<T extends Bill>(bills: T[]): Promise<T[]> {
  const shut = new Set<string>(), ask = [...new Set(bills.filter((b) => (b.paymentType ?? 'BOOKING').toUpperCase() === 'BOOKING' && !(Number(b.paidAmount) > 0) && b.eventId).map((b) => b.eventId!))].slice(0, 10);
  await Promise.all(ask.map(async (id) => {
    try {
      const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/contracts/event/${id}`);
      if (res.ok && isShut((await res.json())?.data ?? null)) shut.add(id);
    } catch { /* the bill stays */ }
  }));
  return bills.filter((b) => !(b.eventId && shut.has(b.eventId) && (b.paymentType ?? 'BOOKING').toUpperCase() === 'BOOKING'));
}

/** {@code unsure}: the answer got lost on the way, so nobody may say that nothing was signed. */
export type Signed = { ok: true; deal: Deal } | { ok: false; unsure: boolean; say?: string };
export async function sign(deal: Deal, name: string, language: Lang, portfolio: boolean | null): Promise<Signed> {
  try {
    const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/contracts/${deal.id}/sign`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, language, sha256: deal.sha256, read: true, adult: true, electronic: true, portfolio }) });
    const body = await res.json().catch(() => null);
    if (res.ok && body?.action === 1) return { ok: true, deal: body.data as Deal };
    return { ok: false, unsure: !body || res.status >= 500, say: res.status < 500 ? body?.message : undefined };
  } catch { return { ok: false, unsure: true }; }
}

/** The client's answer of today about the portfolio. */
export async function savePortfolio(deal: Deal, ok: boolean): Promise<Deal> {
  const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/contracts/${deal.id}/portfolio`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ok }) }), body = await res.json().catch(() => null);
  if (!res.ok || body?.action !== 1) throw new Error(`${res.status}`);
  return body.data as Deal;
}

export async function savePdf(deal: Deal, language: Lang): Promise<void> {
  const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/contracts/${deal.id}/pdf?lang=${language}`);
  if (!res.ok || !(res.headers.get('content-type') ?? '').includes('pdf')) throw new Error(`${res.status}`);
  const url = URL.createObjectURL(await res.blob()), a = document.createElement('a');
  a.href = url; a.download = `Connekyt_${deal.number}.pdf`; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export type Piece = { kind: 'title' | 'part' | 'clause' | 'line'; text: string } | { kind: 'points'; items: string[] } | { kind: 'table'; rows: string[][] };
/** The six signs of the server's ContractText: # part, ## clause, "- " point, | row |, **strong**. Everything else is plain text. */
export function pieces(text: string): Piece[] {
  const out: Piece[] = [];
  for (const raw of text.split('\n')) {
    const l = raw.trim(), last = out[out.length - 1];
    if (!l) continue;
    if (l.startsWith('- ')) { if (last?.kind === 'points') last.items.push(l.slice(2)); else out.push({ kind: 'points', items: [l.slice(2)] }); }
    else if (l.startsWith('|')) { const row = l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()); if (last?.kind === 'table') last.rows.push(row); else out.push({ kind: 'table', rows: [row] }); }
    else if (l.startsWith('## ')) out.push({ kind: 'clause', text: l.slice(3) });
    else if (l.startsWith('# ')) out.push({ kind: out.length ? 'part' : 'title', text: l.slice(2) });
    else out.push({ kind: 'line', text: l });
  }
  return out;
}
/** The server asks the same: a first and a last name, at least four letters. */
export const isFullName = (s: string) => { const n = s.trim().replace(/\s+/g, ' '); return n.length >= 5 && n.length <= 160 && n.includes(' ') && (n.match(/\p{L}/gu)?.length ?? 0) >= 4; };
