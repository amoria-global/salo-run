'use client';
/**
 * Asking the server. An answer is kept for the visit, so a page somebody comes back to is there at once and only then brought up to date.
 * Nothing is kept longer than the tab, and nothing is shared between two people: another account or workspace starts empty.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { getActiveWorkspaceId } from '@/app/lib/workspace';
import { dashboardAuthFetch, useDashboardAuth } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';

export type Answer<T> = { state: 'loading' } | { state: 'missing' } | { state: 'here'; data: T };
const kept = new Map<string, unknown>();

/** HTTP 200 with action 0 is a failure on this backend, so both are asked. */
export async function fetchData<T>(path: string): Promise<T> {
  const res = await dashboardAuthFetch(`${getApiUrl()}${path}`), body = res.ok ? await res.json() : null;
  if (!body || body.action !== 1) throw new Error(body?.message ?? `${res.status}`);
  return body.data as T;
}

/** One setting of the person. What was asked before is forgotten, so the next page does not show the old answer. */
export async function saveSetting(path: string, value: string): Promise<void> {
  const res = await dashboardAuthFetch(`${getApiUrl()}${path}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ value }) }), body = await res.json().catch(() => null);
  if (!res.ok || body?.action !== 1) throw new Error(body?.message ?? `${res.status}`);
  const list = path.slice(0, path.lastIndexOf('/'));
  for (const place of [...kept.keys()]) if (place.endsWith(`|${list}`)) kept.set(place, { ...(kept.get(place) as object), [path.slice(list.length + 1)]: value });
}

/** {@code from}: where the data comes from, a path or a function. Null asks nothing. */
export function useAsk<T>(key: string | null, load?: () => Promise<T>): [Answer<T>, () => void] {
  const { user } = useDashboardAuth(), who = user?.id;
  const [answer, setAnswer] = useState<Answer<T>>({ state: 'loading' }), [again, setAgain] = useState(0);
  const how = useRef(load);
  useEffect(() => { how.current = load; });
  useEffect(() => {
    if (!key || !who) return;
    let alive = true;
    const place = `${who}|${getActiveWorkspaceId() ?? ''}|${key}`, before = kept.get(place) as T | undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnswer(before !== undefined ? { state: 'here', data: before } : { state: 'loading' });
    (how.current ? how.current() : fetchData<T>(key))
      .then((data) => { kept.set(place, data); if (alive) setAnswer({ state: 'here', data }); })
      .catch(() => { if (alive && before === undefined) setAnswer({ state: 'missing' }); });
    return () => { alive = false; };
  }, [key, who, again]);
  return [answer, useCallback(() => setAgain((n) => n + 1), [])];
}

/** Lists come bare or as one page of many. */
export const rowsOf = <T,>(a: Answer<T[] | { content?: T[] } | null>): T[] => (a.state !== 'here' || !a.data ? [] : Array.isArray(a.data) ? a.data : a.data.content ?? []);
