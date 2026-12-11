'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * The shell's motion, shared with the staff dashboards: the menu pill glides to the current page, and the backdrop drifts a
 * little with the pointer. Everything here is decoration. Without it (or with reduced motion) the plain highlight shows.
 */
export default function GlassMotion() {
  const pathname = usePathname();
  const search = useSearchParams()?.toString() || '';

  // The shell stays mounted between pages, so the page area would keep its old scroll position: every page opens at its top.
  useEffect(() => { document.getElementById('g-main')?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [pathname]);

  // Place the pill behind the current menu item, in every menu on screen (sidebar and phone drawer).
  useEffect(() => {
    const place = () => {
      let any = false;
      document.querySelectorAll<HTMLElement>('.g-nav').forEach((nav) => {
        const cur = nav.querySelector<HTMLElement>('.g-nav-link[aria-current="page"]');
        if (!cur || !cur.offsetHeight) { nav.style.setProperty('--ind-on', '0'); return; }
        nav.style.setProperty('--ind-y', `${cur.offsetTop}px`);
        nav.style.setProperty('--ind-h', `${cur.offsetHeight}px`);
        nav.style.setProperty('--ind-on', '1');
        any = true;
      });
      if (any) document.documentElement.setAttribute('data-nav-ind', '1');
      else document.documentElement.removeAttribute('data-nav-ind');
    };
    const raf = requestAnimationFrame(place);
    window.addEventListener('resize', place);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', place); document.documentElement.removeAttribute('data-nav-ind'); };
  }, [pathname, search]);

  // Depth: the backdrop light follows the pointer on a mouse, never on a phone.
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.documentElement;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty('--px', String(e.clientX / window.innerWidth - 0.5));
        root.style.setProperty('--py', String(e.clientY / window.innerHeight - 0.5));
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); if (raf) cancelAnimationFrame(raf); };
  }, []);

  return null;
}
