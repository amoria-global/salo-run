'use client';
/**
 * Home, three rooms of one house. A client finds a table with their days on it, an organizer stands backstage, a photographer is in the
 * studio. Then, for all three: what waits for them, what comes next, and only at the end how it went. The same calls as the older homes.
 */
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { useDashboardAuth } from '@/app/providers/AuthProvider';
import { useWorkspace } from '@/app/providers/WorkspaceProvider';
import { usePermissions } from '@/app/lib/usePermissions';
import { useRouter } from 'next/navigation';
import { SELL_PHOTOS_QUERY } from '@/lib/albums/sellPhotos';
import { normalizeImageUrl } from '@/lib/api';
import { getLandingUrl } from '@/lib/urls';
import { listMine, listReceived, type Pb } from '@/lib/photobooks';
import { rowsOf, useAsk, type Answer } from '../ask';
import { useFrame } from '../Frame';
import { Missing, Pen, Shape, Sign, Sum, named, useHour } from '../parts';
import { baseOf, type Role } from '../rooms';
import Shelf from '../books/Shelf';
import { ClosedBox } from '../books/Box';
import Figures from './Figures';
import Keepsake from './Keepsake';
import { comingUp, dayOf, daysUntil, isLive, isPending, pictureOf, placeOf, waitingFor, type AlbumRow, type EventRow, type Request, type Waiting } from './waiting';
import { useHomeWords } from './words';
import './home.css';

const Studio = dynamic(() => import('./StudioParts'));

/** Today by the visitor's own calendar. */
const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const useToday = () => useMemo(() => isoDay(new Date()), []);
const EVENTS: Record<Role, string> = { client: '/api/remote/customer/events?page=0&size=100', 'event-coordinator': '/api/remote/coordinator/events?page=0&size=100', photographer: '/api/remote/photographer/events' };

type Album = AlbumRow & { photographer?: string; date?: string; receivedDate?: string; thumbnail?: string; coverImage?: string; photoCount?: number; isLocked?: boolean; images?: { fileUrl?: string; thumbUrl?: string }[]; status?: string };
const shots = (a: Album, n = 3): string[] => [a.thumbnail, a.coverImage, ...(a.images ?? []).map((i) => i.thumbUrl || i.fileUrl)].map((u) => normalizeImageUrl(u)).filter((u, i, all): u is string => !!u && all.indexOf(u) === i).slice(0, n);

export default function Home({ role }: { role: Role }) {
  const w = useHomeWords(), base = baseOf(role), today = useToday(), router = useRouter();
  const { user } = useDashboardAuth(), { isShared, isCollaborator } = useWorkspace(), { top, counts, visible } = useFrame();
  const mayBooks = visible({ key: 'Photobooks', word: 'photobooks', href: '', requires: ['events.view'] });
  const [events, askEvents] = useAsk<EventRow[] | { content?: EventRow[] }>(EVENTS[role]);
  const [albums, askAlbums] = useAsk<Album[] | { content?: Album[] }>(role === 'client' ? '/api/remote/customer/albums' : role === 'photographer' ? '/api/remote/photographer/albums' : null);
  const [books] = useAsk<Pb[]>(mayBooks && !isShared ? `books:${role}` : null, () => listMine(role));
  const [received] = useAsk<Pb[]>(role === 'photographer' && mayBooks ? 'books:received' : null, listReceived);
  const [requests] = useAsk<Request[] | { content?: Request[] }>(role === 'photographer' ? '/api/remote/photographer/opportunities?status=PENDING_RESPONSE' : null);

  // A photographer who is not accepted yet belongs to their profile, where the way there is shown. The rule of the older home, unchanged.
  useEffect(() => { if (role === 'photographer' && !isShared && user && user.profileReviewStatus?.toUpperCase() !== 'ACCEPTED') router.replace(`${base}/profile`); }, [role, isShared, user, router, base]);

  const list = rowsOf(events), mine = rowsOf(albums), shelf = books.state === 'here' ? books.data : [], coming = comingUp(list, today);
  const waits = waitingFor({
    role, base, today, events: list, books: shelf, received: received.state === 'here' ? received.data : [], requests: rowsOf(requests), albums: albums.state === 'here' ? mine : null,
    due: role === 'photographer' ? null : top.pendingPaymentWarning, letters: counts.messageCount, walletOff: top.walletStatus === 'SUSPENDED',
    kyc: user && !isCollaborator && !isShared && user.customerType !== 'Viewer' && user.id ? user.kycStatus ?? 'NONE' : undefined,
  });
  // Nothing made, nothing booked, nothing received: the first visit, and it gets a room of its own.
  const settled = events.state === 'here' && (albums.state === 'here' || role === 'event-coordinator') && books.state !== 'loading';
  const first = settled && !isShared && !list.length && !mine.length && !shelf.length && !(received.state === 'here' && received.data.length);

  return (
    <main className="ln hm" data-role={role} data-no-translate="">
      {first ? <First role={role} name={named(user?.firstName)} /> : role === 'client' ? <Table albums={albums} mine={mine} books={shelf} next={coming[0]} name={named(user?.firstName)} />
        : role === 'photographer' ? <StudioHero coming={coming} today={today} albums={mine} known={events.state === 'here'} name={named(user?.displayName || user?.firstName)} /> : <Backstage events={events} next={coming[0]} today={today} name={named(user?.firstName)} />}
      <div className="ln-in">
        <WaitsFor list={waits} ready={events.state !== 'loading' && books.state !== 'loading'} first={first} />
        {events.state === 'missing' && <Missing say={w.missing} again={w.again} onAgain={askEvents} />}
        {role === 'photographer' && <Studio part="week" events={list} today={today} />}
        {role === 'client' && !first && <Albums albums={albums} mine={mine} again={askAlbums} />}
        {!first && coming.length > (role === 'event-coordinator' ? 1 : 0) && role !== 'photographer' && <Next list={role === 'event-coordinator' ? coming.slice(1, 5) : coming.slice(0, 4)} today={today} base={base} />}
        {shelf.length > 0 && <section aria-labelledby="hm-shelf"><Head id="hm-shelf" title={w.shelf.title} href={`${base}/photobooks`} all={w.shelf.all} /><Shelf books={shelf.slice(0, 12)} role={role} /></section>}
        {!first && <Figures role={role} />}
        {role === 'photographer' && <Studio part="grow" events={list} today={today} />}
      </div>
    </main>
  );
}

export function Head({ id, title, href, all }: { id: string; title: string; href?: string; all?: string }) {
  return <header className="hm-head"><h2 id={id}><Pen text={title} brand={false} /></h2>{href && <Link href={href} className="ln-text">{all}</Link>}</header>;
}
const Hello = ({ name }: { name: string }) => { const w = useHomeWords(), h = useHour(); return <p className="hm-hello" data-on={h !== null || undefined}>{h === null ? ' ' : w.hello(h, name)}</p>; };

/* The client's table: their newest pictures, a book in its box and the ticket for the next day, lying as somebody left them. */
function Table({ albums, mine, books, next, name }: { albums: Answer<unknown>; mine: Album[]; books: Pb[]; next?: EventRow; name: string }) {
  const w = useHomeWords(), { language } = useLanguage(), open = mine.filter((a) => !a.isLocked), lead = open[0], pics = open.flatMap((a) => shots(a, a === lead ? 3 : 1).map((src) => ({ src, a }))).slice(0, 4);
  const book = books.find((b) => b.status === 'COMPLETED') ?? books[0], at = '/user/client';
  return (
    <section className="hm-table">
      <div className="hm-wood" aria-hidden="true" />
      <div className="hm-lay">
        {albums.state === 'loading' && [0, 1, 2].map((i) => <span key={i} className="pr" data-at={i} aria-hidden="true"><i /></span>)}
        {pics.map(({ src, a }, i) => (
          <Link key={src} href={`${at}/gallery/albums/${a.id}`} className="pr" data-at={i} aria-label={`${named(a.title)}, ${w.albums.photos(a.photoCount ?? 0)}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" fetchPriority={i === 0 ? 'high' : undefined} />{i === 0 && <b>{named(a.title)}</b>}
          </Link>
        ))}
        {book && <Link href={`${at}/gallery/photobooks/${book.id}`} className="hm-box" aria-label={named(book.name)}><ClosedBox book={book} /></Link>}
        {next && <Link href={`${at}/events/${next.id}`} className="hm-ticket"><small>{new Date(`${dayOf(next)}T12:00`).toLocaleDateString(language, { weekday: 'short', day: 'numeric', month: 'short' })}</small><b>{named(next.title)}</b><span>{(next.startTime ?? '').slice(0, 5)}</span></Link>}
      </div>
      <div className="ln-in hm-say"><Hello name={name} /><h1><Pen text={w.client.title} /></h1><p>{w.client.line}</p>
        <div className="ln-acts"><Link href={`${at}/gallery`} className="ln-btn ln-btn-pink">{w.client.open}</Link><Link href={`${at}/photographers`} className="ln-btn ln-btn-line">{w.client.book}</Link></div>
      </div>
    </section>
  );
}

/* Backstage. The next show decides what the room says and what the big button does. */
function Backstage({ events, next, today, name }: { events: Answer<unknown>; next?: EventRow; today: string; name: string }) {
  const w = useHomeWords(), o = w.organizer, s = w.sheet, { language } = useLanguage(), { canHost } = useFrame(), at = '/user/event-coordinator';
  const n = next ? daysUntil(dayOf(next), today) : 0, live = !!next && isLive(next), title = !next ? o.none : live ? o.live : n <= 0 ? o.today : n === 1 ? o.tomorrow : o.days(n);
  const crew = next?.photographer, who = named(crew?.displayName || [crew?.firstName, crew?.lastName].filter(Boolean).join(' '));
  const facts: [string, ReactNode][] = next ? [[s.when, `${new Date(`${dayOf(next)}T12:00`).toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' })}, ${(next.startTime ?? '').slice(0, 5)}`], [s.where, named(placeOf(next)) || '…'], [s.who, who || s.nobody], [s.stream, next.hasLiveStream ? s.planned : s.off], ...(next.maxGuests ? [[s.guests, w.next.guests(next.maxGuests)] as [string, ReactNode]] : [])] : [];
  return (
    <section className="hm-stage" data-live={live || undefined}>
      <picture aria-hidden="true"><source media="(max-width: 767px)" srcSet="/made/rooms/backstage-tall.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/made/rooms/backstage.webp" alt="" fetchPriority="high" /></picture>
      <i className="hm-beam" aria-hidden="true" />
      <div className="ln-in">
        <div className="hm-say"><Hello name={name} />
          {events.state === 'loading' ? <><Shape h={62} w="min(420px, 90%)" /><Shape h={24} w="60%" /></> : <><h1><Pen text={title} /></h1><p>{next ? named(next.title) : o.noneLine}</p></>}
          <div className="ln-acts">
            {!next ? <Link href={`${at}/events?post=1`} className="ln-btn ln-btn-pink">{o.plan}</Link>
              : <Link href={`${at}/events/${next.id}`} className={`ln-btn ${live || n <= 0 ? 'ln-btn-red' : 'ln-btn-pink'}`}>{live ? o.back : n <= 0 && next.hasLiveStream ? o.golive : o.open}</Link>}
            {next ? <Link href={`${at}/events?post=1`} className="ln-btn hm-glass">{o.plan}</Link> : canHost && <Link href={`${at}/host?new=1`} className="ln-btn hm-glass">{o.golive}</Link>}
          </div>
        </div>
        {next && (
          <article className="hm-sheet" aria-labelledby="hm-sheet"><i className="hm-clip" aria-hidden="true" />
            <h2 id="hm-sheet">{s.title}</h2>
            <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <nav>{([[s.wishes, `${at}/events/${next.id}`], [s.team, `${at}/streams`], [s.sales, `${at}/payments`]] as const).map(([word, to]) => <Link key={word} href={to}>{word}</Link>)}</nav>
          </article>
        )}
      </div>
    </section>
  );
}

/* The studio. Their own newest picture stands on the paper, in the light. */
function StudioHero({ coming, today, albums, known, name }: { coming: EventRow[]; today: string; albums: Album[]; known: boolean; name: string }) {
  const w = useHomeWords(), s = w.studio, { user } = useDashboardAuth(), { canHost, counts } = useFrame(), { isShared } = useWorkspace(), { hasPermission } = usePermissions(), at = '/user/photographer';
  const soon = coming.filter((e) => !isPending(e) && daysUntil(dayOf(e), today) < 7).length, picture = shots(albums[0] ?? {}, 1)[0] ?? normalizeImageUrl(user?.projects?.find((p) => p.projectImage)?.projectImage), asked = counts.opportunityCount;
  return (
    <section className="hm-studio">
      <div className="hm-room" aria-hidden="true">
        {/* eslint-disable @next/next/no-img-element */}
        <img className="hm-day" src="/made/rooms/studio-day.webp" alt="" loading="lazy" /><img className="hm-night" src="/made/rooms/studio-night.webp" alt="" fetchPriority="high" />
        {picture && <span className="hm-print"><img src={picture} alt="" /></span>}
        {/* eslint-enable @next/next/no-img-element */}
      </div>
      <div className="ln-in hm-say"><Hello name={name} /><h1><Pen text={s.title} /></h1><p>{known ? s.line(soon) : ' '}</p>
        <div className="ln-acts">
          {asked > 0 && <Link href={`${at}/opportunities`} className="ln-btn ln-btn-pink">{s.requests}<i className="fr-n">{asked}</i></Link>}
          {hasPermission('events.create') && !isShared && <Link href={`${at}/events?${SELL_PHOTOS_QUERY}`} className={`ln-btn ${asked > 0 ? 'ln-btn-line' : 'ln-btn-pink'}`}>{s.sell}</Link>}
          {!isShared && <Link href={`${at}/profile?tab=packages`} className="ln-btn ln-btn-line hm-second">{s.add}</Link>}
          {canHost && <Link href={`${at}/host?new=1`} className="ln-btn ln-btn-line hm-second">{s.live}</Link>}
        </div>
      </div>
    </section>
  );
}

function First({ role, name }: { role: Role; name: string }) {
  const w = useHomeWords(), [title, line, act] = w.first[role] as string[], site = getLandingUrl();
  const go = role === 'client' ? `${site}/user/find-my-photos` : role === 'photographer' ? '/user/photographer/profile?tab=packages' : '/user/event-coordinator/events?post=1';
  const others: [string, string][] = role === 'client' ? [[w.first.book as string, '/user/client/photographers'], [w.first.watch as string, `${site}/user/events`]] : role === 'photographer' ? [[w.first.sell as string, `/user/photographer/events?${SELL_PHOTOS_QUERY}`]] : [[w.first.book as string, '/user/event-coordinator/photographers'], [w.first.watch as string, `${site}/user/events`]];
  return (
    <section className="hm-first" data-kind={role}>
      <Keepsake role={role} name={name} />
      <div className="hm-say"><Hello name={name} /><h1><Pen text={title} /></h1><p>{line}</p><div className="ln-acts"><a href={go} className="ln-btn ln-btn-pink">{act}</a></div>
        <p className="hm-or">{w.first.other}: {others.map(([word, to], i) => <span key={to}>{i > 0 && ', '}<a href={to}>{word}</a></span>)}</p></div>
    </section>
  );
}

/* What waits, before any number about the past. */
function WaitsFor({ list, ready, first }: { list: Waiting[]; ready: boolean; first: boolean }) {
  const w = useHomeWords(), { top } = useFrame(), { language } = useLanguage(), [all, setAll] = useState(false), [now, setNow] = useState(0);
  useEffect(() => { const t = () => setNow(Date.now()); t(); const i = window.setInterval(t, 30000); return () => window.clearInterval(i); }, []);
  if (!ready) return <section aria-busy="true"><Head id="hm-waits" title={w.waits.title} /><Shape h={76} /><Shape h={76} /></section>;
  if (!list.length) return first ? null : <section className="hm-calm"><Sign name="check" size={26} /><p><b>{w.waits.none}.</b> {w.waits.noneLine}</p></section>;
  const shown = all ? list : list.slice(0, 4), day = (d: string) => new Date(`${d}T12:00`).toLocaleDateString(language, { day: 'numeric', month: 'long' });
  return (
    <section aria-labelledby="hm-waits"><Head id="hm-waits" title={w.waits.title} />
      <ul className="hm-waits">
        {shown.map((x) => {
          const [say, act] = w.kinds[x.kind], minutes = x.until && now ? Math.max(0, Math.round((Date.parse(x.until) - now) / 6e4)) : null, press = x.kind === 'pay' ? () => void top.openPendingPayment() : x.kind === 'proof' || x.kind === 'proofAgain' ? () => top.setShowKycModal(true) : null;
          const name = x.kind === 'letters' ? w.letters(x.count ?? 0) : named(x.name), picture = normalizeImageUrl(x.picture);
          return (
            <li key={x.kind + x.id} data-kind={x.kind}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="hm-thumb" aria-hidden="true">{picture ? <img src={picture} alt="" loading="lazy" /> : <Sign name={x.kind === 'letters' ? 'chat' : x.kind === 'pay' || x.kind === 'wallet' ? 'lock' : x.kind.startsWith('proof') ? 'people' : x.kind.startsWith('book') && x.kind !== 'booking' ? 'book' : x.kind === 'live' ? 'live' : 'calendar'} size={24} />}</span>
              <p><b>{name || say}</b><span>{name ? say : ''}{x.amount !== undefined && <>: <Sum amount={x.amount} /></>}{(x.count ?? 0) > 1 && x.kind === 'pay' ? `, ${w.more(x.count! - 1)}` : ''}{x.date ? `${name ? ', ' : ''}${day(x.date)}` : ''}</span></p>
              {minutes !== null && <em data-soon={minutes < 60 || undefined}>{w.left(minutes)}</em>}
              {press ? <button type="button" className="ln-btn ln-btn-2 ln-btn-navy" onClick={press} aria-label={`${act}: ${name || say}`}>{act}</button> : <Link href={x.href!} className="ln-btn ln-btn-2 ln-btn-navy" aria-label={`${act}: ${name || say}`}>{act}</Link>}
            </li>
          );
        })}
      </ul>
      {list.length > 4 && <button type="button" className="ln-text" onClick={() => setAll(!all)}>{all ? w.waits.few : w.waits.all(list.length - 4)}</button>}
    </section>
  );
}

/* Albums as piles of prints. A new one has a pink corner, one in the archive wears its paper sleeve. */
function Albums({ albums, mine, again }: { albums: Answer<unknown>; mine: Album[]; again: () => void }) {
  const w = useHomeWords(), a = w.albums, site = getLandingUrl(), [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); }, []);
  return (
    <section aria-labelledby="hm-albums"><Head id="hm-albums" title={a.title} href={mine.length ? '/user/client/gallery' : undefined} all={a.all} />
      {albums.state === 'missing' ? <Missing say={w.missing} again={w.again} onAgain={again} /> : albums.state === 'loading' ? <div className="hm-piles">{[0, 1, 2].map((i) => <Shape key={i} h={250} />)}</div>
        : !mine.length ? <div className="hm-none"><h3>{a.none}</h3><p>{a.noneLine}</p><a className="ln-btn ln-btn-2 ln-btn-line" href={`${site}/user/find-my-photos`}>{a.find}</a></div> : (
          <ul className="hm-piles">
            {mine.slice(0, 8).map((x) => {
              const pics = shots(x), fresh = !x.isLocked && !!now && !!x.receivedDate && now - Date.parse(x.receivedDate) < 12096e5;
              return (
                <li key={x.id}><Link href={`/user/client/gallery/albums/${x.id}`} className="pile" data-locked={x.isLocked || undefined}>
                  <span className="pile-pics" aria-hidden="true">{pics.slice().reverse().map((src, i) => {
                    const turn = pics.length - 1 - i;
                    // eslint-disable-next-line @next/next/no-img-element
                    return <img key={src} src={src} alt="" loading="lazy" style={{ '--i': turn } as CSSProperties} />;
                  })}{x.isLocked && <i className="pile-sleeve"><Sign name="lock" size={22} /></i>}{fresh && <i className="pile-new">{a.fresh}</i>}</span>
                  <b>{named(x.title)}</b><small>{x.isLocked ? a.locked : [a.photos(x.photoCount ?? 0), x.photographer && a.by(named(x.photographer))].filter(Boolean).join(', ')}</small>
                </Link></li>
              );
            })}
          </ul>
        )}
    </section>
  );
}

/* The days to come, each a ticket with its picture. */
function Next({ list, today, base }: { list: EventRow[]; today: string; base: string }) {
  const w = useHomeWords(), n = w.next, { language } = useLanguage();
  return (
    <section aria-labelledby="hm-next"><Head id="hm-next" title={n.title} href={`${base}/events`} all={n.all} />
      <ul className="hm-tix">
        {list.map((e) => {
          const d = new Date(`${dayOf(e)}T12:00`), away = daysUntil(dayOf(e), today), picture = normalizeImageUrl(pictureOf(e));
          return (
            <li key={e.id}><Link href={`${base}/events/${e.id}`} className="tix" data-live={isLive(e) || undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="tix-pic" aria-hidden="true">{picture && <img src={picture} alt="" loading="lazy" />}</span>
              <span className="tix-day"><b>{d.getDate()}</b>{d.toLocaleDateString(language, { month: 'short' })}</span>
              <span className="tix-say"><b>{named(e.title)}</b><small>{[(e.startTime ?? '').slice(0, 5), named(placeOf(e))].filter(Boolean).join(', ')}</small>
                <em data-kind={isLive(e) ? 'live' : isPending(e) ? 'pending' : e.isPublished === false && base.includes('coordinator') ? 'hidden' : undefined}>{isLive(e) ? n.live : isPending(e) ? n.pending : e.isPublished === false && base.includes('coordinator') ? n.hidden : away <= 0 ? n.today : away === 1 ? n.tomorrow : n.days(away)}</em></span>
            </Link></li>
          );
        })}
      </ul>
    </section>
  );
}
