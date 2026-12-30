'use client';
import { useSyncExternalStore } from 'react';
import { THEME_COOKIE, type Theme } from './look';

const EVENT = 'ck-theme';
export const themeNow = (): Theme => (document.documentElement.getAttribute('data-ck-theme') === 'dark' ? 'dark' : 'light');

/** One choice for the website and the dashboard: the cookie belongs to .connekyt.com, like the language. */
export function keepTheme(t: Theme) {
  const end = `=${t}; path=/; max-age=31536000; SameSite=Lax`;
  if (location.hostname.endsWith('connekyt.com')) document.cookie = `${THEME_COOKIE}${end}; domain=.connekyt.com; Secure`;
  else document.cookie = `${THEME_COOKIE}${end}`;
}

function apply(t: Theme) {
  const html = document.documentElement;
  if (t === 'dark') html.setAttribute('data-ck-theme', 'dark'); else html.removeAttribute('data-ck-theme');
  html.setAttribute('data-theme', t);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0b111d' : '#083A85');
  window.dispatchEvent(new Event(EVENT));
}

/** Turns the page over, opening from the switch like an iris, exactly as on the website. */
export function setTheme(t: Theme, from?: { x: number; y: number }) {
  try { ['connekt-theme', 'connekt-theme-client', 'connekt-theme-photographer'].forEach((k) => localStorage.setItem(k, t)); } catch { /* it is only forgotten later */ }
  keepTheme(t);
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
  if (!from || !doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { apply(t); return; }
  const html = document.documentElement;
  html.classList.add('ck-turning');
  const turn = doc.startViewTransition(() => apply(t));
  const r = Math.hypot(Math.max(from.x, innerWidth - from.x), Math.max(from.y, innerHeight - from.y));
  turn.ready.then(() => html.animate({ clipPath: [`circle(0 at ${from.x}px ${from.y}px)`, `circle(${r}px at ${from.x}px ${from.y}px)`] }, { duration: 520, easing: 'cubic-bezier(.3, .7, .2, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  turn.finished.catch(() => {}).then(() => html.classList.remove('ck-turning'));
}

const subscribe = (cb: () => void) => { window.addEventListener(EVENT, cb); return () => window.removeEventListener(EVENT, cb); };
export const useThemeNow = () => useSyncExternalStore(subscribe, themeNow, (): Theme => 'dark');
