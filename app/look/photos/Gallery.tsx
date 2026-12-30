'use client';
/**
 * All albums of a client or an organizer. The newest lies open at the top, the others as piles. Search, occasion, photographer, the archive
 * and both ways to look at the list are as before. Removing an album now truly removes it: it used to vanish only until the next visit.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { showOriginal, smallOf } from '@/lib/smallPhoto';
import { clientAlbumLink } from '@/app/components/gallery/useClientGallery';
import { useLanguage } from '@/app/context/LanguageContext';
import { useTheme } from '@/app/context/ThemeContext';
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';
import { getLandingUrl } from '@/lib/urls';
import { rowsOf, useAsk } from '../ask';
import { Choice, Dots, Find, Nothing, Pick, Share, Sure, Top } from '../kit';
import { Missing, Shape, named } from '../parts';
import type { Role } from '../rooms';
import Pile, { shotsOf } from './Pile';
import { usePhotoWords } from './words';
import './photos.css';

const Restore = dynamic(() => import('@/app/components/ArchiveRestoreFlow'), { ssr: false }), NewBook = dynamic(() => import('@/app/components/events/NewPhotobookModal'), { ssr: false });
export type Row = { id: string; title?: string; photographer?: string; category?: string; date?: string; receivedDate?: string; thumbnail?: string; photoCount?: number; images?: { fileUrl?: string }[]; isLocked?: boolean; lockedAt?: string | null; archiveFee?: number | null; archiveCurrency?: string | null; eventId?: string | null; shareCode?: string | null };

export async function removeAlbum(id: string): Promise<void> {
  const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/customer/albums/${id}`, { method: 'DELETE' }), body = await res.json().catch(() => null);
  if (!res.ok || body?.action === 0) throw new Error(body?.message ?? '');
}

export default function Gallery({ role }: { role: Role }) {
  const w = usePhotoWords(), { t, language } = useLanguage(), { colors, actualTheme } = useTheme(), router = useRouter(), params = useSearchParams(), base = `/user/${role}`, site = getLandingUrl();
  const [answer, again] = useAsk<Row[]>('/api/remote/customer/albums'), rows = rowsOf(answer);
  const [side, setSide] = useState<'all' | 'archive'>('all'), [word, setWord] = useState(''), [kind, setKind] = useState('All'), [who, setWho] = useState('All');
  const [share, setShare] = useState<Row | null>(null), [gone, setGone] = useState<Row | null>(null), [back, setBack] = useState<Row | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [removed, setRemoved] = useState<string[]>([]), [making, setMaking] = useState(false), [now, setNow] = useState(0);
  // Links from elsewhere open the three steps to a new book here (?tab=photobooks&create=1).
  useEffect(() => { setNow(Date.now()); if (params?.get('create') === '1' || params?.get('tab') === 'photobooks') setMaking(true); }, [params]);

  const albums = useMemo(() => rows.filter((a) => !removed.includes(a.id)).sort((a, b) => (b.receivedDate ?? '').localeCompare(a.receivedDate ?? '')), [rows, removed]);
  const kinds = [...new Set(albums.map((a) => a.category).filter((x): x is string => !!x))], people = [...new Set(albums.map((a) => a.photographer).filter((x): x is string => !!x))], sleeping = albums.filter((a) => a.isLocked).length;
  const q = word.trim().toLowerCase(), list = albums.filter((a) => (side === 'archive' ? a.isLocked : true) && (kind === 'All' || a.category === kind) && (who === 'All' || a.photographer === who) && (!q || `${a.title} ${a.photographer}`.toLowerCase().includes(q)));
  const quiet = !q && kind === 'All' && who === 'All' && side === 'all', lead = quiet ? list.find((a) => !a.isLocked) : undefined, others = list.filter((a) => a !== lead);
  const day = (d?: string) => { const x = d ? new Date(d) : null; return x && !Number.isNaN(+x) ? x.toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
  const line = (a: Row) => (a.isLocked ? w.archived : [w.photos(a.photoCount ?? 0), a.photographer && w.by(named(a.photographer))].filter(Boolean).join(', '));
  const link = (a: Row) => clientAlbumLink({ shareCode: a.shareCode ?? null }), at = (a: Row) => `${base}/gallery/albums/${a.id}`;
  const deeds = (a: Row) => [!!link(a) && { word: w.share, go: () => setShare(a) }, !!a.isLocked && { word: w.restore, go: () => setBack(a) }, { word: w.remove, sign: 'trash' as const, bad: true, go: () => { setError(null); setGone(a); } }];
  const remove = async () => { if (!gone) return; setBusy(true); try { await removeAlbum(gone.id); setRemoved((r) => [...r, gone.id]); setGone(null); again(); } catch (e) { setError((e as Error).message || w.removeFail); } finally { setBusy(false); } };

  return (
    <main className="ln kt ph" data-no-translate="">
      <div className="ln-in">
        {answer.state === 'here' && !albums.length ? <Nothing title={w.empty} line={w.emptyLine}><a className="ln-btn ln-btn-pink" href={`${site}/user/find-my-photos`}>{w.find}</a><Link className="ln-btn ln-btn-line" href={`${base}/photographers`}>{w.book}</Link></Nothing> : (
          <Top title={w.title} line={answer.state === 'here' ? w.line(albums.length, albums.reduce((n, a) => n + (a.photoCount ?? 0), 0)) : ' '}><button type="button" className="ln-btn ln-btn-pink" onClick={() => setMaking(true)}>{w.makeBook}</button><a className="ln-btn ln-btn-line" href={`${site}/user/find-my-photos`}>{w.find}</a></Top>
        )}
        {albums.length > 2 && (
          <div className="kt-tools"><div><Find value={word} onChange={setWord} label={w.search} />{kinds.length > 1 && <Pick value={kind} onChange={setKind} label={w.kinds} options={[['All', w.kinds], ...kinds.map((k) => [k, t(k)] as [string, string])]} />}{people.length > 1 && <Pick value={who} onChange={setWho} label={w.people} options={[['All', w.people], ...people.map((p) => [p, named(p)] as [string, string])]} />}</div>
            {sleeping > 0 && <Choice value={side} onChange={setSide} options={[['all', w.all, albums.length], ['archive', w.archive, sleeping]]} />}</div>
        )}
        {answer.state === 'loading' && <div role="status" className="hm-piles" style={{ marginTop: 34 }}>{[0, 1, 2, 3].map((i) => <Shape key={i} h={250} />)}</div>}
        {answer.state === 'missing' && <Missing say={w.missing} again={w.again} onAgain={again} />}
        {lead && (
          <article className="ph-lead">
            <Link href={at(lead)} className="ph-sheet" aria-label={`${w.open}: ${named(lead.title)}`}>{shotsOf(lead, 5).map((src, i) => {
              // eslint-disable-next-line @next/next/no-img-element
              return <img key={src} src={smallOf(src)} alt="" fetchPriority={i === 0 ? 'high' : undefined} onError={(e) => { showOriginal(e.currentTarget, src); }} />;
            })}</Link>
            <div><p className="kt-state" data-tone="new">{now && lead.receivedDate && now - Date.parse(lead.receivedDate) < 12096e5 ? w.newest : w.came(day(lead.receivedDate))}</p><h2>{named(lead.title)}</h2><p>{line(lead)}</p>
              <div className="ln-acts"><Link href={at(lead)} className="ln-btn ln-btn-navy">{w.open}</Link>{link(lead) && <button type="button" className="ln-btn ln-btn-line" onClick={() => setShare(lead)}>{w.share}</button>}<Dots label={w.deeds(named(lead.title))} deeds={deeds(lead).slice(1)} /></div></div>
          </article>
        )}
        {others.length > 0 && <ul className="hm-piles ph-all">{others.map((a) => <li key={a.id}><Pile album={a} href={at(a)} name={named(a.title)} line={line(a)} locked={a.isLocked} fresh={now && a.receivedDate && now - Date.parse(a.receivedDate) < 12096e5 && !a.isLocked ? w.newest : undefined}><Dots label={w.deeds(named(a.title))} deeds={deeds(a)} /></Pile></li>)}</ul>}
        {answer.state === 'here' && albums.length > 0 && !list.length && <Nothing title={w.none} line={w.noneLine} />}
      </div>
      {share && <Share title={w.shareTitle(named(share.title))} line={w.shareLine} link={link(share)} code={share.shareCode} text={w.shareText(named(share.title))} file={`Connekyt_${share.shareCode}.png`} onClose={() => setShare(null)} />}
      {gone && <Sure title={w.removeTitle} line={w.removeLine(named(gone.title))} yes={w.removeYes} bad busy={busy} error={error} onNo={() => setGone(null)} onYes={() => void remove()} />}
      {back && <Restore album={{ id: back.id, title: named(back.title), eventId: back.eventId, photographer: back.photographer, lockedAt: back.lockedAt, archiveFee: back.archiveFee, archiveCurrency: back.archiveCurrency }} colors={colors} actualTheme={actualTheme} onClose={() => setBack(null)} onRestored={() => { setBack(null); again(); }} />}
      {making && <NewBook albumId={params?.get('albumId') ?? undefined} onClose={() => setMaking(false)} onCreated={(id) => router.push(`${base}/gallery/photobooks/${id}`)} />}
    </main>
  );
}
