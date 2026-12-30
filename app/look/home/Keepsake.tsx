'use client';
/**
 * What somebody made while they signed up on the website hangs here when they arrive: the photobooth strip of a client, the backstage pass
 * of an organizer, the print of a photographer. The drawing and the swing are the website's (app/sign/Stage.tsx there), finished.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { useDashboardAuth } from '@/app/providers/AuthProvider';
import { normalizeImageUrl } from '@/lib/api';
import type { Role } from '../rooms';
import './keepsake.css';

const PASS = { en: ['Event crew', 'Organizer', 'All areas'], fr: ['Équipe', 'Organisation', 'Accès total'], es: ['Equipo', 'Organización', 'Acceso total'] };
/** The same hand the website writes names with: capital letters, never all capitals. */
const inPen = (s: string) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|\s)\p{L}/gu, (x) => x.toUpperCase()) : s);
const bars = (of: string) => { let h = 7; const out: string[] = []; for (let i = 0, x = 0; x < 100; i++) { h = (h * 31 + (of.charCodeAt(i % Math.max(1, of.length)) || 9)) % 997; const w = 1 + (h % 4), g = 1 + ((h >> 3) % 3); out.push(`M${x} 0h${w}v20h-${w}z`); x += w + g; } return out.join(''); };

export default function Keepsake({ role, name }: { role: Role; name: string }) {
  const { language } = useLanguage(), { user } = useDashboardAuth(), who = inPen(name), size = { '--len': Math.max(9, who.length) } as CSSProperties, [crew, job, areas] = PASS[language];
  const own = normalizeImageUrl(user?.projects?.find((p) => p.projectImage)?.projectImage ?? user?.profilePicture);
  return (
    <div className="ks" data-kind={role} aria-hidden="true"><i className="ks-light" /><i className="ks-wire" />
      <Hang at={role === 'photographer' ? 2 : -1.4} reach={role === 'event-coordinator' ? 420 : 300}>
        {role !== 'event-coordinator' && <i className="ks-peg" />}
        {role === 'client' ? <div className="ob ob-strip">{[1, 2, 3, 4].map((n) => <span key={n} style={{ backgroundImage: `url(/made/sign/booth-${n}.webp)` }} />)}<b style={size}>{who}</b></div>
          : role === 'event-coordinator' ? <div className="ob ob-pass"><u><i /></u><div><small>{crew}</small><span className="ob-face" /><b>{who}</b><em>{job}</em><svg viewBox="0 0 100 20" preserveAspectRatio="none"><path d={bars(who || 'connekyt')} /></svg><strong>{areas}</strong></div></div>
            : <div className="ob ob-print"><span className="ob-face" style={{ backgroundImage: `url(${own ?? '/made/sign/wire-1.webp'})` }} /><b style={size}>{who}</b></div>}
      </Hang>
    </div>
  );
}

/** Swings like a real thing: when it arrives, when somebody passes over it, and as far as it is pulled. Nothing runs while it hangs still. */
function Hang({ children, at, reach }: { children: ReactNode; at: number; reach: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const n = el.current, wall = n?.closest<HTMLElement>('.ks');
    if (!n || !wall || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let a = at, v = at > 0 ? -46 : 46, raf = 0, last = 0, held: { x: number; from: number } | null = null, px = NaN;
    const pull = 2600 / reach, show = () => n.style.setProperty('--a', `${a.toFixed(2)}deg`);
    const tick = (t: number) => { const d = Math.min(32, t - last || 16) / 1000; last = t; if (!held) { v += (-pull * 4 * (a - at) - 1.5 * v) * d; a += v * d; } show(); if (held || Math.abs(v) > 0.25 || Math.abs(a - at) > 0.06) raf = requestAnimationFrame(tick); else { a = at; show(); raf = 0; } };
    const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const over = (e: PointerEvent) => {
      if (held) { a = Math.max(-38, Math.min(38, held.from - ((e.clientX - held.x) / reach) * 57)); return; }
      const r = n.getBoundingClientRect(), was = px; px = e.clientX;
      if (Number.isNaN(was) || e.clientX < r.left - 30 || e.clientX > r.right + 30 || e.clientY > r.bottom + 30) return;
      v += Math.max(-9, Math.min(9, -(px - was) * 0.5)); go();
    };
    const down = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; e.preventDefault(); held = { x: e.clientX, from: a }; v = 0; n.setPointerCapture(e.pointerId); go(); }, up = () => { held = null; go(); };
    wall.addEventListener('pointermove', over, { passive: true }); n.addEventListener('pointerdown', down); n.addEventListener('pointerup', up); n.addEventListener('pointercancel', up); go();
    return () => { cancelAnimationFrame(raf); wall.removeEventListener('pointermove', over); n.removeEventListener('pointerdown', down); n.removeEventListener('pointerup', up); n.removeEventListener('pointercancel', up); };
  }, [at, reach]);
  return <div ref={el} className="ks-hang" style={{ '--a': `${at}deg` } as CSSProperties}>{children}</div>;
}
