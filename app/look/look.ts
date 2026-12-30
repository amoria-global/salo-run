/**
 * The look that continues the website. Which pages have it, and which colours are on, is known before the first paint:
 * proxy.ts decides and tells the root layout through a request header, and the theme travels in a cookie both sites can read.
 *
 * Server settings: UI_LOOK = off | allowlist | all (default all since 31 December 2026), with UI_GLASS_ALLOWLIST for the accounts.
 * The way back: UI_LOOK=off and a restart. Everything the older look needs is still there until each section is approved.
 */
export const LOOK_HEADER = 'x-ck-look';

/** Written by the website as well. "light" or "dark"; nobody who has not chosen gets anything but the website's own default. */
export const THEME_COOKIE = 'ck_theme';
export type Theme = 'light' | 'dark';
export const themeOf = (raw: string | undefined | null): Theme => (raw === 'light' ? 'light' : 'dark');

/** Pages inside one of the three dashboards. The shared pages (password, no access) follow with their section. */
export const isRoomPath = (path: string) => /^\/user\/(photographer|client|event-coordinator)(\/|$)/.test(path);

/** Pages already drawn in this look. The others stand inside the new frame in their older form. */
export const isDrawn = (path: string) =>
  /^\/user\/(client|event-coordinator)\/home\/?$/.test(path) || /^\/user\/photographer\/dashboard\/?$/.test(path)
  || /^\/user\/(client|event-coordinator|photographer)\/photobooks(\/[^/]+)?\/?$/.test(path)
  || /^\/user\/(client|event-coordinator)\/gallery(\/(photobooks|albums)\/[^/]+)?\/?$/.test(path);

/** Redrawn too, but their windows were written for the browser only, so the server sends the shape of the page and the browser fills it. */
export const isLate = (path: string) => /^\/user\/(client|event-coordinator|photographer)\/(events|payments)(\/[^/]+)?\/?$/.test(path) || /^\/user\/(client|event-coordinator|photographer)\/contracts\/(event\/)?[^/]+\/?$/.test(path) || /^\/user\/(client|event-coordinator|photographer)\/(preferences|milestones|photographers|clients|opportunities|inbox|notifications|streams|host|wallet|transaction|all-transactions|payroll-report|donate|explore\/saved|explore\/purchases)\/?$/.test(path) || /^\/user\/(client|event-coordinator|photographer)\/profile\/?$/.test(path) || /^\/user\/photographer\/collaborate(\/|$)/.test(path);

/**
 * Runs first in <head>. The server has already written the colours it knows; this settles "as my device does", which only the device
 * knows, and carries the choice over to the older pages, which read data-theme.
 */
export const LOOK_SCRIPT = `(function(){try{var d=document.documentElement,m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark)/),t=m?m[1]:'dark';
if(localStorage.getItem('connekt-theme')==='system')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
d.setAttribute('data-theme',t);if(t==='dark')d.setAttribute('data-ck-theme','dark');else d.removeAttribute('data-ck-theme')}catch(e){}})();`;
