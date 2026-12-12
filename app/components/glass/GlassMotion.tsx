'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * The shell's motion, shared with the staff dashboards: the menu pill glides to the current page, and the backdrop drifts a
 * little with the pointer. Everything here is decoration. Without it (or with reduced motion) the plain highlight shows.
 */
/** A full-screen overlay drawn with inline styles: a dialog, or a modal that carries no dialog role. */
const OVERLAY = '[role="dialog"][aria-modal="true"][style*="fixed"], #g-main > * div[style*="position: fixed"][style*="inset"]';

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
    // the menu gains and loses items as permissions and the workspace load, which moves every item: place the pill again each time
    let again = 0;
    const settle = () => { if (!again) again = requestAnimationFrame(() => { again = 0; place(); }); };
    const mo = new MutationObserver(settle);
    document.querySelectorAll('.g-nav').forEach((n) => mo.observe(n, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-current', 'class'] }));
    window.addEventListener('resize', place);
    return () => { cancelAnimationFrame(raf); if (again) cancelAnimationFrame(again); mo.disconnect(); window.removeEventListener('resize', place); document.documentElement.removeAttribute('data-nav-ind'); };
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

  // Blocks that start below the fold fade up once as they scroll into view. If anything here fails the blocks simply stay visible.
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const host = document.getElementById('g-main');
    if (!host) return;
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        const el = en.target as HTMLElement;
        io.unobserve(el);
        el.classList.add('gm-go');
        requestAnimationFrame(() => {
          el.classList.remove('gm-pre');
          window.setTimeout(() => el.classList.remove('gm-go'), 700);
        });
      }
    }, { root: host, threshold: 0.05 });
    const hb = host.getBoundingClientRect();
    const timer = window.setTimeout(() => {
      const root = host.lastElementChild;
      if (!root) return;
      root.querySelectorAll<HTMLElement>(':scope > :is(.g-panel, .ck-card, [class$="-card"])').forEach((el) => {
        if (el.getBoundingClientRect().top < hb.bottom - 40) return;
        el.classList.add('gm-pre');
        io.observe(el);
      });
    }, 450);
    return () => { window.clearTimeout(timer); io.disconnect(); host.querySelectorAll('.gm-pre, .gm-go').forEach((el) => el.classList.remove('gm-pre', 'gm-go')); };
  }, [pathname]);

  // Dialogs built with inline styles have no backdrop or Esc handling of their own. A press on the dimmed area outside the card, or
  // Esc, presses the dialog's own Cancel or Close button, so whatever that button cleans up still runs.
  useEffect(() => {
    const closer = (dlg: Element) => [...dlg.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => !b.disabled && (/^(cancel|close|not now|no|back|done)$/i.test((b.textContent || '').trim()) || /^close/i.test(b.getAttribute('aria-label') || '')));
    const press = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t?.matches?.(OVERLAY)) return;
      closer(t)?.click();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const all = document.querySelectorAll(OVERLAY);
      const top = all[all.length - 1];
      if (top) closer(top)?.click();
    };
    document.addEventListener('mousedown', press);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', press); document.removeEventListener('keydown', esc); };
  }, []);

  // Older modals draw a card with no close button of their own. Give each one a close button in its top corner that presses the
  // card's own Cancel or Close button (so whatever that button cleans up still runs). A card with no such button is left alone.
  useEffect(() => {
    const LEGACY = 'div[style*="position: fixed"][style*="inset: 0"]:not([role="dialog"]) > div:first-child';
    const DIALOG = '[role="dialog"][aria-modal="true"][style*="fixed"] > div:first-child';
    const WHITE = /background(-color)?:\s*(rgb\(255, 255, 255\)|white|#fff)/i;
    const closeOf = (card: Element) => [...card.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => !b.disabled && !b.hasAttribute('data-gm-x') && (/^(cancel|close|not now|no|back|done|dismiss)$/i.test((b.textContent || '').trim()) || /^close/i.test(b.getAttribute('aria-label') || '')));
    // a backdrop that closes the modal when pressed has a click handler of its own (React keeps it on the element)
    const closesOnBackdrop = (ov: Element | null) => {
      if (!ov) return false;
      const k = Object.keys(ov).find((n) => n.startsWith('__reactProps'));
      return !!k && typeof (ov as unknown as Record<string, { onClick?: unknown }>)[k]?.onClick === 'function';
    };
    const decorate = () => {
      document.querySelectorAll<HTMLElement>(`${LEGACY}, ${DIALOG}`).forEach((card) => {
        const isDialog = card.parentElement?.getAttribute('role') === 'dialog';
        if (card.querySelector(':scope > [data-gm-x], :scope > * > [data-gm-x]') || (!isDialog && !WHITE.test(card.getAttribute('style') || ''))) return;
        if (isDialog && card.querySelector('button[aria-label*="lose" i]')) return;
        if (!closeOf(card) && !closesOnBackdrop(card.parentElement)) return;
        const x = document.createElement('button');
        x.type = 'button';
        x.setAttribute('data-gm-x', '1');
        x.setAttribute('aria-label', 'Close');
        x.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        x.addEventListener('click', (e) => {
          e.stopPropagation();
          const b = closeOf(card);
          if (b) b.click(); else card.parentElement?.click();
        });
        card.insertBefore(x, card.firstChild);
      });
    };
    // The shell's own dialogs (.gp-modal) that were built without a close button in their header get one too.
    const decoratePanels = () => {
      document.querySelectorAll<HTMLElement>('.gp-scrim > .gp-modal').forEach((card) => {
        if (card.querySelector('[data-gm-x], button[aria-label*="lose" i], .gp-modal-x')) return;
        const scrim = card.parentElement;
        const x = document.createElement('button');
        x.type = 'button';
        x.setAttribute('data-gm-x', 'panel');
        x.setAttribute('aria-label', 'Close');
        x.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
        x.addEventListener('click', (e) => {
          e.stopPropagation();
          const b = closeOf(card);
          if (b) b.click(); else scrim?.click();
        });
        card.appendChild(x);
      });
    };
    decorate();
    decoratePanels();
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; decorate(); decoratePanels(); }); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); document.querySelectorAll('[data-gm-x]').forEach((n) => n.remove()); };
  }, []);

  // Numbers count up the first time they appear, and a soft light follows the pointer across cards.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // The text this script last wrote into a number, per text node: a change to anything else is the page's own update.
    const mine = new WeakMap<Text, string>();
    const animate = (node: Text) => {
      const original = node.data;
      const m = /^(\D*?)(\d[\d,]*)(\.(\d+))?(\D*)$/.exec(original.trim());
      if (!m) return;
      const target = Number(m[2].replace(/,/g, '') + (m[3] ?? ''));
      if (!Number.isFinite(target) || target < 2) return;
      const dec = m[4]?.length ?? 0;
      const grouped = m[2].includes(',');
      const show = (n: number) => {
        const [i, f] = n.toFixed(dec).split('.');
        return m[1] + (grouped ? Number(i).toLocaleString('en-US') : i) + (f ? '.' + f : '') + m[5];
      };
      const t0 = performance.now();
      const step = (now: number) => {
        // the page changed the text meanwhile: stop and leave it alone
        const wrote = mine.get(node);
        if (wrote !== undefined && node.data !== wrote) return;
        const p = Math.min(1, Math.max(0, (now - t0) / 850));
        const v = target * (1 - Math.pow(1 - p, 3));
        const next = p >= 1 ? original : show(v);
        mine.set(node, next);
        node.data = next;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const numberNode = (el: Element) => {
      if (el.closest('[role="status"], [aria-live], .g-menu, .g-palette')) return null;
      // the one text node that holds digits, however deeply it is nested (a currency code may sit beside it in its own element)
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const texts: Text[] = [];
      for (let n = walker.nextNode(); n && texts.length < 3; n = walker.nextNode()) if (/[0-9]/.test((n as Text).data)) texts.push(n as Text);
      return texts.length === 1 ? texts[0] : null;
    };
    const seen = new WeakSet<Element>();
    const countUp = (el: Element) => {
      if (seen.has(el)) return;
      seen.add(el);
      const node = numberNode(el);
      if (node) animate(node);
    };
    const scan = (root: ParentNode) => {
      if ((root as Element).matches?.('.g-num')) countUp(root as Element);
      root.querySelectorAll?.('.g-num').forEach(countUp);
    };
    const host = document.getElementById('g-main');
    scan(host ?? document);
    const mo = new MutationObserver((muts) => {
      for (const mu of muts) {
        if (mu.type === 'characterData') {
          // a number whose text the page rewrote (the balance after it loads, a new period): count to the new value
          const node = mu.target as Text;
          const el = node.parentElement?.closest('.g-num') ?? null;
          if (!el || mine.get(node) === node.data) continue;
          if (numberNode(el) === node) animate(node);
        } else {
          mu.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n as Element); });
        }
      }
    });
    mo.observe(host ?? document.body, { childList: true, subtree: true, characterData: true });

    let raf = 0;
    const glow = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || raf) return;
      const card = (e.target as Element | null)?.closest<HTMLElement>('#g-main :is(.g-panel, .ck-card, .gh-kpi, .gh-tile, [class$="-card"])');
      if (!card) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!card.hasAttribute('data-gm-glow') && !card.hasAttribute('data-gm-no')) {
          let ok = getComputedStyle(card, '::after').content === 'none';
          if (ok && getComputedStyle(card).position === 'static') {
            // the light is a layer inside the card, so the card must be a positioning box; skip cards whose content is positioned itself
            const kids = card.querySelectorAll('*');
            let positioned = false;
            for (let i = 0; i < kids.length && i < 300 && !positioned; i++) {
              const p = getComputedStyle(kids[i]).position;
              positioned = p === 'absolute' || p === 'fixed';
            }
            if (positioned) ok = false; else card.style.position = 'relative';
          }
          card.setAttribute(ok ? 'data-gm-glow' : 'data-gm-no', '1');
        }
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    };
    document.addEventListener('pointermove', glow, { passive: true });
    return () => { mo.disconnect(); document.removeEventListener('pointermove', glow); if (raf) cancelAnimationFrame(raf); };
  }, [pathname]);

  return null;
}
