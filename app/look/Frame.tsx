'use client';
/**
 * The frame: the website's bar with the person's own rooms in it, and on a phone a row for the thumb. Every number and every action in it
 * comes from the hooks the older bar used (useTopbarState, useNavBadges), asked once here and handed to the page as well.
 */
import { createContext, Suspense, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { SUPPORTED_LANGUAGES, useLanguage } from '@/app/context/LanguageContext';
import { requestDesktopAlerts } from '@/app/lib/notificationAlerts';
import { usePermissions } from '@/app/lib/usePermissions';
import { useDashboardAuth } from '@/app/providers/AuthProvider';
import { useWorkspace } from '@/app/providers/WorkspaceProvider';
import { SHARED_WORKSPACE_HIDDEN } from '@/app/components/sidebar';
import { useHostEntry } from '@/app/components/useHostEntry';
import { useNavBadges } from '@/app/components/navBadges';
import { useTopbarState } from '@/app/components/topbarState';
import GlassBanners from '@/app/components/glass/GlassBanners';
import GlassDialogs from '@/app/components/glass/GlassDialogs';
import { MoneyTabs } from '@/app/components/glass/GlassShell';
import { getLandingUrl } from '@/lib/urls';
import { isDrawn, isLate } from './look';
import { Later } from './LookContext';
import { Shape, Sign, Sum, named } from './parts';
import { barOf, isHere, moreOf, roleOf, thumbOf, type Role, type Room } from './rooms';
import { setTheme, useThemeNow } from './theme';
import { useFrameWords } from './words';

const Search = dynamic(() => import('./Search'), { ssr: false });

/** The tour of the User Guide that fits the account. */
const GUIDE: Record<Role, string> = { client: '/user/guide#home', photographer: '/user/guide#ready', 'event-coordinator': '/user/guide#plan' };
type State = { role: Role; top: ReturnType<typeof useTopbarState>; counts: ReturnType<typeof useNavBadges>; canHost: boolean; hostLine: string; visible: (r: Room) => boolean };
const FrameState = createContext<State | null>(null);
/** What the frame already knows: the person, unread counts, the wallet, what is to be paid. A page asks here instead of the server. */
export function useFrame(): State {
  const s = useContext(FrameState);
  if (!s) throw new Error('useFrame stands inside the frame');
  return s;
}

const ROOM = (key: string, requires: string[]): Room => ({ key, word: 'messages', href: '', requires });

export default function Frame({ children }: { children: ReactNode }) {
  const path = usePathname() || '', role = roleOf(path), c = useFrameWords();
  const top = useTopbarState(role), counts = useNavBadges(role), host = useHostEntry();
  const { hasAny } = usePermissions(), { isShared, isCollaborator } = useWorkspace();
  // The older menu's rules, unchanged: permissions of a team member, and what a shared workspace does not contain.
  const visible = useCallback((r: Room) => (!r.requires || hasAny(r.requires)) && (!r.hosts || (host.canHost && !isShared))
    && !(role === 'photographer' && isShared && (SHARED_WORKSPACE_HIDDEN.has(r.key) || (isCollaborator && r.key === 'Wallet'))), [hasAny, host.canHost, isShared, isCollaborator, role]);
  const main = useRef<HTMLDivElement>(null), money = /\/(wallet|payments|transactions?|all-transactions|payroll-report)(\/|$)/.test(path);
  const waiting = <div className="ln fr-waiting" role="status" aria-label={c.loading}><Shape h={44} w="min(340px, 70%)" /><Shape h={220} /><Shape h={120} /></div>;

  return (
    <FrameState.Provider value={{ role, top, counts, canHost: host.canHost && !isShared, hostLine: host.caption, visible }}>
      <a href="#page" className="fr-skip" data-no-translate="" onClick={(e) => { e.preventDefault(); main.current?.focus(); }}>{c.skip}</a>
      <Suspense fallback={<div className="nv" style={{ height: 64 }} />}><Bar /></Suspense>
      <div id="page" ref={main} tabIndex={-1} className="fr-page">
        {isDrawn(path) ? children : isLate(path) ? <Later meanwhile={waiting}>{money && !/\/payments\/./.test(path) && <Tabs role={role} path={path} />}{children}</Later> : (
          <div className="fr-old">
            <Later meanwhile={waiting}>
              {money && <div className="g-banners"><GlassBanners role={role} state={top} /></div>}
              <MoneyTabs role={role} />
              <div className="g-page-host">{children}</div>
            </Later>
          </div>
        )}
      </div>
      <GlassDialogs role={role} state={top} />
    </FrameState.Provider>
  );
}

/** The money rooms belong together; each keeps its own address. */
function Tabs({ role, path }: { role: Role; path: string }) {
  const c = useFrameWords(), { visible } = useFrame(), b = `/user/${role}`, pay = { requires: ['payments.view'] };
  const tabs: Room[] = role === 'photographer' ? [{ key: 'Wallet', word: 'wallet', href: `${b}/wallet`, ...pay }, { key: 'Transactions', word: 'transactions', href: `${b}/transaction`, ...pay }, { key: 'Transactions', word: 'all', href: `${b}/all-transactions`, ...pay }, { key: 'Transactions', word: 'payroll', href: `${b}/payroll-report`, ...pay }] : [{ key: 'Payments', word: 'payments', href: `${b}/payments`, ...pay }, { key: 'Wallet', word: 'wallet', href: `${b}/wallet`, ...pay }];
  return <nav className="ln fr-tabs" aria-label={c.rooms.money} data-no-translate=""><div className="ln-in ln-chips">{tabs.filter(visible).map((r) => <Link key={r.word} href={r.href} className="ln-chip" aria-current={path === r.href ? 'page' : undefined}>{c.rooms[r.word]}</Link>)}</div></nav>;
}

const face = (picture: string | undefined, name: string) => (
  <span className="nv-face">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {picture ? <img src={picture} alt="" width={36} height={36} /> : name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()}
  </span>
);
const Arrow = () => <svg className="nv-chev" width="10" height="7" viewBox="0 0 10 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m1 1 4 4 4-4" /></svg>;
const N = ({ n, end = 99 }: { n: number; end?: number }) => (n > 0 ? <i className="fr-n">{n > end ? `${end}+` : n}</i> : null);

function Bar() {
  const c = useFrameWords(), { role, top, counts, visible } = useFrame(), { language, setLanguage } = useLanguage(), { user } = useDashboardAuth();
  const path = usePathname() || '', search = useSearchParams()?.toString() || '', site = getLandingUrl();
  const [open, setOpen] = useState<'more' | 'lang' | 'news' | 'me' | null>(null), [sheet, setSheet] = useState(false), [find, setFind] = useState(false), [scrolled, setScrolled] = useState(false);
  const burger = useRef<HTMLButtonElement>(null), sheetEl = useRef<HTMLDivElement>(null), opener = useRef<HTMLElement | null>(null);
  const toggle = (what: typeof open) => (e: { currentTarget: HTMLElement }) => { opener.current = e.currentTarget; setOpen(open === what ? null : what); };

  // Going to another page closes everything.
  const [last, setLast] = useState(path + search);
  if (path + search !== last) { setLast(path + search); setOpen(null); setSheet(false); }

  useEffect(() => {
    const roll = () => setScrolled(window.scrollY > 8);
    const outside = (e: PointerEvent) => { if (!(e.target as Element).closest('[data-pop], .nv-panel')) setOpen(null); };
    const keys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind(true); }
      if (e.key !== 'Escape') return;
      setSheet((s) => { if (s) burger.current?.focus(); return false; });
      setOpen((o) => { if (o) opener.current?.focus(); return null; });
    };
    roll();
    window.addEventListener('scroll', roll, { passive: true }); document.addEventListener('pointerdown', outside); document.addEventListener('keydown', keys);
    return () => { window.removeEventListener('scroll', roll); document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', keys); };
  }, []);

  // The phone menu covers the page: the page stays still behind it, and Tab stays inside it.
  useEffect(() => {
    if (!sheet) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const all = [burger.current!, ...sheetEl.current!.querySelectorAll<HTMLElement>('a[href], button, select')].filter((x) => x.offsetParent !== null || x === burger.current);
      const at = all.indexOf(document.activeElement as HTMLElement), end = all.length - 1;
      if (at === -1 || (e.shiftKey ? at === 0 : at === end)) { e.preventDefault(); all[e.shiftKey && at !== -1 ? end : 0].focus(); }
    };
    document.addEventListener('keydown', trap);
    return () => { document.body.style.overflow = before; document.removeEventListener('keydown', trap); };
  }, [sheet]);

  const name = user ? named(top.getUserDisplayName()) : '', rooms = barOf(role).filter(visible), more = moreOf(role).map((g) => ({ ...g, rooms: g.rooms.filter(visible) })).filter((g) => g.rooms.length);
  const inMore = more.some((g) => g.rooms.some((r) => isHere(r, path, search))) && !rooms.some((r) => isHere(r, path, search));
  const count = (r: Room) => (r.count === 'messages' ? counts.messageCount : r.count === 'opportunities' ? counts.opportunityCount : 0);
  const link = (r: Room, className?: string) => <Link href={r.href} className={className} aria-current={isHere(r, path, search) ? 'page' : undefined}>{c.rooms[r.word]}<N n={count(r)} /></Link>;
  const siteLinks: [string, string][] = [[c.siteLinks.find, '/user/find-my-photos'], [c.siteLinks.photographers, '/user/photographers'], [c.siteLinks.events, '/user/events'], [c.siteLinks.explore, '/explore'], [c.siteLinks.guide, GUIDE[role]]];
  const leave = () => { setOpen(null); setSheet(false); top.setShowLogoutModal(true); };
  const due = role === 'photographer' ? null : top.pendingPaymentWarning, thumb = thumbOf(role), unread = top.unreadCount, letters = counts.messageCount;
  const needsProof = !!user && user.kycStatus !== 'APPROVED' && user.kycStatus !== 'PENDING' && user.customerType !== 'Viewer' && !top.isCollaborator;
  const money = <select value={top.currency} onChange={(e) => top.setCurrency(e.target.value as typeof top.currency)}>{top.currencies.map((x) => <option key={x.code} value={x.code}>{x.code}</option>)}</select>;

  return (
    <>
      <nav className="nv" aria-label={c.label} data-no-translate="" data-solid={scrolled || !!open || sheet || undefined} style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: sheet ? 10000 : 50 }}>
        <div className="nv-bar">
          <a href={site || '/'} className="nv-logo" aria-label={c.site}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-192.png" width={46} height={46} alt="" /><span>Connekyt</span>
          </a>
          <div className="nv-links">
            {rooms.map((r) => <div key={r.word} className="nv-top">{link(r, 'nv-link')}</div>)}
            <div className="nv-top" data-pop=""><button type="button" className="nv-link nv-link-btn" aria-expanded={open === 'more'} aria-controls="nv-panel" aria-current={inMore ? 'page' : undefined} onClick={toggle('more')}>{c.more}<Arrow /></button></div>
          </div>
          <div className="nv-tools">
            {due && due.count > 0 && <button type="button" className="fr-due" onClick={() => void top.openPendingPayment()}><span>{c.due} <Sum amount={due.totalAmount} /></span><b>{c.pay}</b></button>}
            <button type="button" className="fr-icon fr-wide" aria-label={`${c.search}, Ctrl K`} title={`${c.search} (Ctrl K)`} onClick={() => setFind(true)}><Sign name="search" size={19} /></button>
            {visible(ROOM('Inbox', ['messages.view'])) && <Link href={`/user/${role}/inbox`} className="fr-icon fr-wide" aria-label={letters ? c.messagesUnread(letters) : c.rooms.messages} title={c.rooms.messages}><Sign name="chat" /><N n={letters} end={9} /></Link>}
            <div className="nv-hold" data-pop="">
              <button type="button" className="fr-icon" aria-expanded={open === 'news'} aria-label={unread ? c.newsUnread(unread) : c.newsTitle} title={c.newsTitle} onClick={toggle('news')}><Sign name="bell" /><N n={unread} end={9} /></button>
              {open === 'news' && <News close={() => setOpen(null)} />}
            </div>
            <div className="nv-hold nv-wide" data-pop="">
              <button type="button" className="nv-tool" aria-expanded={open === 'lang'} aria-label={`${c.language}: ${SUPPORTED_LANGUAGES.find((l) => l.code === language)?.nativeLabel}`} onClick={toggle('lang')}>{language.toUpperCase()}<Arrow /></button>
              {open === 'lang' && <div className="nv-pop">{SUPPORTED_LANGUAGES.map((l) => <button key={l.code} type="button" lang={l.code} aria-pressed={language === l.code} onClick={() => { setLanguage(l.code); setOpen(null); }}>{l.nativeLabel}</button>)}</div>}
            </div>
            <ThemeButton />
            <div className="nv-hold nv-wide" data-pop="">
              <button type="button" className="nv-me" aria-expanded={open === 'me'} aria-label={c.account} onClick={toggle('me')}>{face(user?.profilePicture, name)}</button>
              {open === 'me' && (
                <div className="nv-pop nv-pop-me fr-me">
                  <p><b>{name}</b><span>{user?.email}</span></p>
                  <Link href={`/user/${role}/profile`}>{c.rooms.profile}</Link>
                  {visible(ROOM('Preferences', ['settings.manage'])) && <Link href={`/user/${role}/preferences`}>{c.rooms.preferences}</Link>}
                  {needsProof && <button type="button" onClick={() => { setOpen(null); top.setShowKycModal(true); }}>{c.verify}</button>}
                  <label>{c.currency}{money}</label><hr /><button type="button" className="fr-out" onClick={leave}>{c.logout}</button>
                </div>
              )}
            </div>
            <button ref={burger} type="button" className="nv-burger" aria-expanded={sheet} aria-controls="nv-sheet" aria-label={sheet ? c.close : c.menu} onClick={() => setSheet(!sheet)}><i /><i /></button>
          </div>
        </div>

        <div id="nv-panel" className="nv-panel" data-open={open === 'more' ? '' : undefined} inert={open !== 'more'}>
          <div className="nv-panel-in fr-more">
            <p className="nv-panel-title">{c.moreTitle}</p>
            <div className="fr-groups">{more.map((g) => <div key={g.word}><p>{c.groups[g.word]}</p><ul className="nv-kinds">{g.rooms.map((r) => <li key={r.word}>{link(r)}</li>)}</ul></div>)}</div>
            <div className="nv-panel-go"><span className="fr-site">{c.siteLinks.title}</span>{siteLinks.map(([word, to]) => <a key={to} href={site + to}>{word}</a>)}</div>
          </div>
        </div>

        <div id="nv-sheet" ref={sheetEl} className="nv-sheet" data-open={sheet || undefined} inert={!sheet} onClick={(e) => { if ((e.target as Element).closest('a')) setSheet(false); }}>
          <div className="nv-sheet-scroll">
            <section className="fr-first"><ul>{rooms.map((r) => <li key={r.word}>{link(r)}</li>)}<li><button type="button" onClick={() => { setSheet(false); setFind(true); }}>{c.search}</button></li></ul></section>
            {more.map((g) => <section key={g.word}><h2>{c.groups[g.word]}</h2><ul>{g.rooms.map((r) => <li key={r.word}>{link(r)}</li>)}</ul></section>)}
            <section><h2>{c.siteLinks.title}</h2><ul>{siteLinks.map(([word, to]) => <li key={to}><a href={site + to}>{word}</a></li>)}</ul></section>
            <div className="nv-sheet-lang" role="group" aria-label={c.language}>{SUPPORTED_LANGUAGES.map((l) => <button key={l.code} type="button" lang={l.code} aria-pressed={language === l.code} onClick={() => setLanguage(l.code)}>{l.nativeLabel}</button>)}</div>
            <ThemeRow />
            <label className="fr-me">{c.currency}{money}</label>
          </div>
          <div className="nv-sheet-end">
            <p className="nv-sheet-me">{face(user?.profilePicture, name)}<span><b>{name}</b><small>{user?.email}</small></span></p>
            {needsProof && <button type="button" className="nv-signup" onClick={() => { setSheet(false); top.setShowKycModal(true); }}>{c.verify}</button>}
            <button type="button" className="nv-login" onClick={leave}>{c.logout}</button>
          </div>
        </div>
      </nav>
      <div className="nv-space" style={{ height: 64 }} />

      <nav className="fr-thumb" aria-label={c.menu} data-no-translate="">
        {thumb.rooms.slice(0, 2).map((r) => <Link key={r.word} href={r.href} aria-current={isHere(r, path, search) ? 'page' : undefined}><Sign name={r.word === 'home' ? 'home' : r.word === 'photos' ? 'photo' : 'calendar'} size={23} />{c.rooms[r.word]}</Link>)}
        <Link href={thumb.act.href} className="fr-act" data-live={thumb.act.word === 'golive' || undefined}><span><Sign name={thumb.act.word === 'golive' ? 'live' : thumb.act.word === 'add' ? 'plus' : 'camera'} size={25} /></span>{c.acts[thumb.act.word]}</Link>
        <Link href={thumb.rooms[2].href} aria-current={isHere(thumb.rooms[2], path, search) ? 'page' : undefined}><Sign name="chat" size={23} />{c.rooms.messages}<N n={letters} end={9} /></Link>
        <button type="button" aria-expanded={sheet} aria-controls="nv-sheet" onClick={() => setSheet(true)}><Sign name="menu" size={23} />{c.more}</button>
      </nav>
      {find && <Search onClose={() => setFind(false)} />}
    </>
  );
}

function News({ close }: { close: () => void }) {
  const c = useFrameWords(), { role, top } = useFrame(), { t } = useLanguage();
  return (
    <div className="nv-pop fr-news" role="dialog" aria-label={c.newsTitle}>
      <header>{c.newsTitle}{top.unreadCount > 0 && <button type="button" onClick={top.markAllAsRead}>{c.newsRead}</button>}</header>
      {top.notifications.length === 0 ? <p className="fr-none">{c.newsNone}</p> : (
        <div className="fr-list">{top.notifications.slice(0, 12).map((n) => <button key={n.id} type="button" className="fr-new" data-unread={!n.read || undefined} onClick={() => top.handleNotificationClick(n)}><i /><b>{t(n.title)}</b><span>{t(n.message)}</span><time>{n.time}</time></button>)}</div>
      )}
      {top.desktopAlerts === 'default' && <button type="button" onClick={async () => top.setDesktopAlerts(await requestDesktopAlerts())}>{c.alerts}</button>}
      <Link href={`/user/${role}/notifications`} onClick={close}>{c.newsAll}</Link>
    </div>
  );
}

const Sun = () => <svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="9" r="3.6" fill="currentColor" stroke="none" /><path d="M9 1v1.8M9 15.2V17M1 9h1.8M15.2 9H17M3.3 3.3l1.3 1.3M13.4 13.4l1.3 1.3M14.7 3.3l-1.3 1.3M4.6 13.4l-1.3 1.3" /></svg>;
const Moon = () => <svg width="17" height="17" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M15.9 11.4A7.2 7.2 0 0 1 6.6 2.1a7.2 7.2 0 1 0 9.3 9.3z" /></svg>;
/** Drawn both ways and shown by the colours the server wrote, so it is right in the first picture as well. */
function ThemeButton() {
  const c = useFrameWords(), dark = useThemeNow() === 'dark';
  return <button type="button" className="nv-theme" aria-pressed={dark} aria-label={c.dark} title={dark ? c.light : c.dark} onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(); setTheme(dark ? 'light' : 'dark', { x: b.left + b.width / 2, y: b.top + b.height / 2 }); }}>{dark ? <Sun /> : <Moon />}</button>;
}
function ThemeRow() {
  const c = useFrameWords(), theme = useThemeNow();
  return <div className="nv-sheet-lang nv-sheet-theme" role="group" aria-label={c.theme}>{(['light', 'dark'] as const).map((t) => <button key={t} type="button" aria-pressed={theme === t} onClick={(e) => { if (t !== theme) setTheme(t, { x: e.clientX, y: e.clientY }); }}>{t === 'light' ? <Sun /> : <Moon />}{t === 'light' ? c.light : c.dark}</button>)}</div>;
}
