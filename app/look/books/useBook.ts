'use client';
/**
 * Everything one photobook can do, taken over from PhotobookDetailView without a change: the one action that matters now, the note for the
 * photographer, the order of the photos, and each step only after a yes. The page draws; it decides nothing.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { acceptBook, closeBook, deleteDraft, getBook, nextAction, requestChanges, resubmitBook, saveEdits, sendBook, type Pb, type Shelf } from '@/lib/photobooks';
import type { Role } from '../rooms';

export type Ask = 'send' | 'accept' | 'resubmit' | 'close' | 'delete';

export function useBook(role: Role) {
  const { id } = useParams<{ id: string }>(), search = useSearchParams(), received = role === 'photographer' && search?.get('received') === '1', side: Shelf = received ? 'received' : 'mine';
  const [book, setBook] = useState<Pb | null>(null), [missing, setMissing] = useState<string | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [order, setOrder] = useState<string[] | null>(null), [ask, setAsk] = useState<Ask | null>(null), [done, setDone] = useState<Ask | 'changes' | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setMissing(null);
    try { setBook(await getBook(id, role, received)); setOrder(null); } catch (e) { setMissing((e as Error).message); }
  }, [id, role, received]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const photos = useMemo(() => {
    const base = book?.photos ?? [];
    if (!order) return base;
    const byId = new Map(base.map((p) => [p.id, p]));
    return [...order.map((x) => byId.get(x)).filter((p): p is NonNullable<typeof p> => !!p), ...base.filter((p) => !order.includes(p.id))];
  }, [book?.photos, order]);
  const status = (book?.status ?? '').toUpperCase(), canEdit = received && (status === 'SENT_TO_PHOTOGRAPHER' || status === 'PHOTOGRAPHER_EDITING');
  const changed = !!book && !!order && order.join() !== book.photos.map((p) => p.id).join();

  const run = async (what: () => Promise<unknown>, after?: () => void) => {
    setBusy(true); setError(null);
    try { await what(); if (after) after(); else await load(); return true; } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); setAsk(null); }
  };
  const place = (from: number, to: number) => {
    const ids = photos.map((p) => p.id);
    if (to < 0 || to >= ids.length || from === to) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]); setOrder(ids);
  };
  const save = () => saveEdits(book!.id, photos.map((p) => p.id));
  /** After the person said yes. {@code leave}: where to go when the book is no longer here. */
  const confirmed = async (what: Ask, leave: () => void) => {
    if (!book) return;
    const ok = what === 'send' ? await run(() => sendBook(book.id, role)) : what === 'accept' ? await run(() => acceptBook(book.id, role))
      : what === 'resubmit' ? await run(async () => { if (changed) await save(); await resubmitBook(book.id); }) : what === 'close' ? await run(() => closeBook(book.id), leave) : await run(() => deleteDraft(book.id, role), leave);
    if (ok) setDone(what);
  };
  const sendNote = async (note: string) => { if (book && await run(() => requestChanges(book.id, role, note))) { setDone('changes'); return true; } return false; };

  return { book, missing, load, busy, error, photos, received, side, canEdit, changed, place, save: () => run(save), ask, setAsk, confirmed, sendNote, done, action: book ? nextAction(book, side, photos.length > 0) : 'none' as const };
}
