'use client';
/**
 * Finding a room or something of one's own. The rooms come from the same list as the menu, so what somebody reads there is what they can type
 * here; the older names still work. From two letters on, the person's own events, clients and packages are looked up on the server.
 */
import { useRouter } from 'next/navigation';
import { useEffect, useId, useState } from 'react';
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { useLanguage } from '@/app/context/LanguageContext';
import { getApiUrl } from '@/lib/api';
import Dialog from './Dialog';
import { useFrame } from './Frame';
import { Sign, named, type SignName } from './parts';
import { barOf, baseOf, moreOf } from './rooms';
import { useFrameWords } from './words';

const W = {
  en: { hint: 'A page, an event, a client', none: (q: string) => `Nothing for “${q}”.`, wait: 'Looking', bad: 'Your events and clients cannot be searched right now. Pages still can.', rooms: 'Pages', event: 'Event', client: 'Client', package: 'Package', close: 'Close' },
  fr: { hint: 'Une page, un événement, un client', none: (q: string) => `Rien pour « ${q} ».`, wait: 'Un instant', bad: 'Impossible de chercher dans vos événements et clients en ce moment. Les pages, oui.', rooms: 'Pages', event: 'Événement', client: 'Client', package: 'Forfait', close: 'Fermer' },
  es: { hint: 'Una página, un evento, un cliente', none: (q: string) => `Nada para «${q}».`, wait: 'Un momento', bad: 'Ahora no se puede buscar en tus eventos y clientes. En las páginas, sí.', rooms: 'Páginas', event: 'Evento', client: 'Cliente', package: 'Paquete', close: 'Cerrar' },
};
export const SEARCH_WORDS = W;
type Hit = { id: string; title: string; date?: string };
type Row = { key: string; name: string; line: string; href: string; sign: SignName };
/** Without accents and capitals, so "evenements" finds "Événements". */
export const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

export default function Search({ onClose }: { onClose: () => void }) {
  const { role, visible } = useFrame(), c = useFrameWords(), { language } = useLanguage(), w = W[language], router = useRouter(), id = useId(), base = baseOf(role);
  const [q, setQ] = useState(''), [at, setAt] = useState(0), [mine, setMine] = useState<Row[]>([]), [state, setState] = useState<'' | 'wait' | 'bad'>('');
  useEffect(() => {
    const need = q.trim();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (need.length < 2) { setMine([]); setState(''); return; }
    let on = true; setState('wait');
    const later = setTimeout(async () => {
      try {
        const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/${role === 'photographer' ? 'photographer' : role === 'client' ? 'customer' : 'coordinator'}/search?q=${encodeURIComponent(need)}`), body = res.ok ? await res.json() : null;
        if (body?.action !== 1) throw new Error();
        const d = body.data as { events?: Hit[]; clients?: Hit[]; packages?: Hit[] };
        if (!on) return;
        const day = (s?: string) => { const x = s ? new Date(s.length === 10 ? `${s}T12:00` : s) : null; return x && !Number.isNaN(+x) ? x.toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
        setMine([...(d.events ?? []).map((e): Row => ({ key: `e${e.id}`, name: named(e.title), line: [w.event, day(e.date)].filter(Boolean).join(', '), href: `${base}/events/${e.id}`, sign: 'calendar' })), ...(d.clients ?? []).map((e): Row => ({ key: `c${e.id}`, name: named(e.title), line: w.client, href: `${base}/clients`, sign: 'home' })), ...(d.packages ?? []).map((e): Row => ({ key: `p${e.id}`, name: named(e.title), line: w.package, href: `${base}/profile?tab=packages`, sign: 'gift' }))]);
        setState('');
      } catch { if (on) { setMine([]); setState('bad'); } }
    }, 250);
    return () => { on = false; clearTimeout(later); };
  }, [q, role, base, language, w]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setAt(0); }, [q, mine]);

  const need = plain(q), rooms = [...barOf(role), ...moreOf(role).flatMap((g) => g.rooms)].filter((r, i, all) => visible(r) && all.findIndex((x) => x.href === r.href) === i).filter((r) => !need || plain(c.rooms[r.word]).includes(need) || plain(r.key).includes(need));
  const rows: Row[] = [...mine, ...rooms.map((r): Row => ({ key: r.href, name: c.rooms[r.word], line: '', href: r.href, sign: 'right' }))], go = (r?: Row) => { if (r) { onClose(); router.push(r.href); } };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = (at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % Math.max(1, rows.length); setAt(n); document.getElementById(`${id}-${n}`)?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); go(rows[at]); }
  };
  return (
    <Dialog labelledBy={id} top onClose={onClose} closeLabel={w.close}>
      <div className="fr-find"><h2 id={id} className="ln-hear">{c.search}</h2>
        <label><Sign name="search" size={24} /><input autoFocus type="text" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder={w.hint} aria-label={c.search} role="combobox" aria-expanded="true" aria-controls={`${id}-l`} aria-activedescendant={rows[at] ? `${id}-${at}` : undefined} autoComplete="off" /></label>
        <p role="status">{state === 'bad' ? w.bad : !rows.length ? (state === 'wait' ? w.wait : w.none(q.trim())) : ''}</p>
        <ul id={`${id}-l`} role="listbox" aria-label={c.search} data-many={rows.length > 9 || undefined}>{rows.map((r, i) => (
          <li key={r.key} id={`${id}-${i}`} role="option" aria-selected={i === at} onMouseMove={() => { if (i !== at) setAt(i); }} onClick={() => go(r)}><Sign name={r.sign} size={19} /><b>{r.name}</b>{r.line && <small>{r.line}</small>}</li>
        ))}</ul>
      </div>
    </Dialog>
  );
}
