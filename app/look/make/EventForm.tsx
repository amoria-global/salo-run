'use client';
/**
 * Making an event and changing one, for a client and for an organizer: the poster hangs on the wall and fills with every answer. The fields,
 * the draft that is kept, the checks before sending and the sending itself are those of useClientEvents and useCoordinatorEvents; this is the
 * room around them. What is missing is said in its own place, on the step where it stands.
 */
import { useEffect, useState } from 'react';
import { eventPriceError } from '@/app/components/eventPriceValidation';
import { eventFieldId } from '@/app/components/events/AttendanceField';
import LocationRulesField from '@/app/components/LocationRulesField';
import { useLanguage } from '@/app/context/LanguageContext';
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';
import { hasRealVenue, validateEventForm, type AttendanceChoice } from '@/lib/events/eventFormRules';
import { isWedding, sayFor } from '@/lib/wishes/naming';
import { getPlatformConfig } from '@/lib/platformConfig';
import { Sign, named, priced } from '../parts';
import Making, { Ask, Band, Few, Lay, Month, toWrong } from './Making';
import Poster from './Poster';
import { useMakeWords } from './words';

/* The two hooks differ in a few names only; the older pages take them the same way. */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Ctl = any;
/* eslint-enable @typescript-eslint/no-explicit-any */
type Person = { id: string; name: string; image?: string; speciality?: string };
type Pack = { id: string; packageName: string; price: number; currencyAbbreviation?: string; description?: string; durationHours: number; includedPhotos: number; includedVideos: number };
type Part = 'look' | 'day' | 'place' | 'guests' | 'price' | 'who';
type Need = 'cover' | 'title' | 'category' | 'eventDate' | 'startTime' | 'attendance' | 'venueName' | 'city' | 'price' | 'group' | 'wishInvites';
const PART_OF: Record<Need, Part> = { cover: 'look', title: 'look', category: 'look', eventDate: 'day', startTime: 'day', attendance: 'place', venueName: 'place', city: 'place', wishInvites: 'guests', price: 'price', group: 'price' };
const HOURS = ['08:00', '09:00', '10:00', '11:00', '14:00', '16:00', '18:00', '20:00'], LONG = [2, 3, 4, 6, 8];

const iso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const after = (t: string, hours: number) => { const x = (minutes(t) + hours * 60) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
export const lasts = (from: string, to: string) => (from && to ? ((minutes(to) - minutes(from) + 1440) % 1440) / 60 : null);

export default function EventForm({ ctl: c, role, mode }: { ctl: Ctl; role: 'client' | 'event-coordinator'; mode: 'create' | 'edit' }) {
  const words = useMakeWords(), w = words.event, { t, language } = useLanguage(), make = mode === 'create', pre = make ? 'create' : 'edit', organizer = role === 'event-coordinator';
  const get = (k: string): string => c[`${pre}${k}`] ?? '', set = (k: string) => c[`set${make ? 'Create' : 'Edit'}${k}`] as (v: unknown) => void;
  const cover = get('BannerImagePreview') || '', title = get('Title'), kind = get('Category'), day = get('Date'), start = get('Time'), end = get('EndTime'), venue = get('VenueName'), city = get('City'), price = get('Price'), money = get('PriceCurrency') || 'RWF', group = String(get('GroupDiscount') ?? '');
  const come = c[`${pre}Attendance`] as AttendanceChoice | null, wishes = c[`${pre}WishInvites`] as boolean | null, tags = (c[`${pre}Tags`] ?? []) as string[], whoId = get('PhotographerId');
  const parts: Part[] = ['look', 'day', 'place', 'guests', ...(organizer ? ['price' as const] : []), 'who'], [part, setPart] = useState<Part>('look'), step = parts.indexOf(part) + 1;
  const [seen, setSeen] = useState<Part[]>([]), [all, setAll] = useState(false), [busy, setBusy] = useState(false), [tag, setTag] = useState(''), working = busy || !!c.isSubmitting;

  // What is missing, by the same rules the older form uses; an organizer also says what it costs.
  const sum = Number(price.replace(/[^\d]/g, '')), feeWrong = organizer && price !== '' ? eventPriceError(price, money) : null, rules = validateEventForm({ hasCover: !make || !!cover, title, category: String(kind), eventDate: day, startTime: start, attendance: come, venueName: venue, city, wishInvites: wishes }, { legacyLocation: !make });
  const need: Partial<Record<Need, string>> = Object.fromEntries(Object.keys(rules).map((k) => [k, k === 'venueName' && venue.trim() && !hasRealVenue(venue) ? w.realPlace : w.need[k as Need]]));
  if (organizer && make && price === '') need.price = w.need.price; else if (feeWrong) need.price = t(feeWrong);
  if (organizer && make && group === '') need.group = w.need.group;
  const wrongIn = (p: Part) => (Object.keys(need) as Need[]).some((k) => PART_OF[k] === p), say = (k: Need) => (all || seen.includes(PART_OF[k]) ? need[k] ?? null : null);

  const now = JSON.stringify([cover.slice(-40), title, kind, day, start, end, come, venue, city, get('Address'), get('MaxGuests'), get('Organizer'), get('Description'), tags, wishes, price, money, group, whoId]), [before] = useState(now);
  const go = (p: Part) => { c.setSubmitError?.(null); setPart(p); };
  const next = () => { if (wrongIn(part)) { setSeen((s) => [...s, part]); toWrong(); return; } go(parts[step]); };
  const finish = async () => {
    const bad = parts.find(wrongIn);
    if (bad) { setAll(true); go(bad); toWrong(); return; }
    setBusy(true);
    try { await (make ? c.handleCreateEvent() : c.handleEditEvent()); } finally { setBusy(false); }
  };
  const close = () => { if (make) { c.resetCreateForm(false); c.setShowCreateModal(false); } else { c.setShowEditModal(false); c.setEditEvent(null); } };
  // A step nobody has to answer is still one the person may want to leave: Enter in a line goes on, it never sends the whole form.
  const enter = (e: React.KeyboardEvent) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement && e.target.type !== 'file') { e.preventDefault(); if (make && step < parts.length) next(); } };
  const addTag = () => { const x = tag.replace(/^#+/, '').trim(); if (x && !tags.includes(x)) set('Tags')([...tags, x]); setTag(''); };

  const people = [...(c.pastPhotographers ?? []), ...(c.platformPhotographers ?? [])] as Person[], who: Person | null = whoId ? people.find((p) => p.id === whoId) ?? { id: whoId, name: make ? w.chosen : c.editEvent?.photographerName || w.chosen, image: make ? undefined : c.editEvent?.photographerImage } : null;
  const shown = day ? new Date(`${day.slice(0, 10)}T12:00`).toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '', place = come === 'STREAM_ONLY' ? w.live : named([venue, city].filter(Boolean).join(', '));
  const poster = { src: cover, title: named(title), day, time: [start, end].filter(Boolean).join(' - '), place, kind: kind && t(String(kind)), tags, by: who ? named(who.name) : '', price: !organizer || price === '' ? '' : sum ? priced(sum, money, language) : w.gratis };
  const kinds = [...((c.eventCategories ?? []) as { id: string; name: string }[])]; if (kind && !kinds.some((k) => k.name === kind)) kinds.push({ id: String(kind), name: String(kind) });
  const heads: Record<Part, [string, string]> = { look: [w.look, w.lookLine], day: [w.day, w.dayLine], place: [w.place, w.placeLine], guests: [w.guests, w.guestsLine], price: [w.price, w.priceLine], who: [w.who, w.whoLine] };
  const size = getPlatformConfig().streaming.groupSize, word = sayFor({ title, tags, category: String(kind) }), invite = isWedding({ title, tags, category: String(kind) }) ? w.wishes : w.moments, last = step === parts.length;

  return (
    <Making label={make ? w.make : w.change} thing={<Poster {...poster} />} band={<Band src={cover || undefined} title={named(title) || (make ? w.make : w.change)} line={shown || (title ? (make ? w.make : w.change) : '')} />} steps={parts.map((p) => w.steps[p])} step={step} onStep={(n) => go(parts[n - 1])} open={!make} wrong={parts.flatMap((p, i) => (wrongIn(p) && (all || seen.includes(p)) ? [i + 1] : []))}
      title={heads[part][0]} line={heads[part][1]} back={make && step > 1 ? () => go(parts[step - 2]) : undefined} onClose={close} busy={working} dirty={!make && now !== before} error={c.submitError ? t(c.submitError) : null} turn={part}
      foot={<><p>{make && <small>{c.showDraftRestoredNotice ? w.restored : w.kept}</small>}</p>{make && !last ? <button type="button" className="ln-btn ln-btn-pink" disabled={working} onClick={next}>{words.next}</button> : <button type="button" className="ln-btn ln-btn-pink" disabled={working} onClick={() => void finish()}>{working ? (make ? w.creating : words.saving) : make ? w.create : words.save}</button>}</>}>
      <div onKeyDown={enter}>
        {part === 'look' && <>
          <div className="mk-field" data-bad={!!say('cover') || undefined}><Lay id={eventFieldId('cover')} kind="cover" say={cover ? w.other : w.picture} line={w.pictureLine} seen={cover} disabled={working} onChange={make ? c.handleBannerImageChange : c.handleEditBannerImageChange} />{say('cover') && <small className="mk-bad" role="alert">{say('cover')}</small>}</div>
          <Ask name={w.name} wrong={say('title')}><input id={eventFieldId('title')} className="mk-big" value={title} maxLength={120} disabled={working} placeholder={w.nameLike} aria-invalid={!!say('title')} onChange={(e) => set('Title')(e.target.value)} /></Ask>
          <Ask name={w.kind} wrong={say('category')} group><Few id={eventFieldId('category')} look="chips" label={w.kind} value={String(kind) || null} disabled={working} options={kinds.map((k) => ({ value: k.name, label: t(k.name) }))} onPick={(v) => set('Category')(v)} /></Ask>
        </>}
        {part === 'day' && <>
          <Ask name={w.dayName} wrong={say('eventDate') ?? (make && c.dateError ? t(c.dateError) : null)} group><Month id={eventFieldId('eventDate')} label={w.dayName} value={day.slice(0, 10)} min={make ? iso() : undefined} disabled={working} onPick={(d) => { if (make) c.setDateError?.(''); set('Date')(d); }} /></Ask>
          <Ask name={w.start} wrong={say('startTime') ?? (make && c.timeError ? t(c.timeError) : null)} group><div className="mk-time">
            {HOURS.map((h) => <button key={h} type="button" className="ln-chip" aria-pressed={start === h} disabled={working} onClick={() => { const n = lasts(start, end); if (make) c.setTimeError?.(''); set('Time')(h); if (n) set('EndTime')(after(h, n)); }}>{h}</button>)}
            <input id={eventFieldId('startTime')} type="time" aria-label={w.start} value={start} disabled={working} aria-invalid={!!say('startTime')} onChange={(e) => { if (make) c.setTimeError?.(''); set('Time')(e.target.value); }} /></div></Ask>
          {start && <Ask name={w.long} free group><div className="mk-time">
            {LONG.map((n) => <button key={n} type="button" className="ln-chip" aria-pressed={lasts(start, end) === n} disabled={working} onClick={() => set('EndTime')(after(start, n))}>{w.hours(n)}</button>)}
            <button type="button" className="ln-chip" aria-pressed={!end} disabled={working} onClick={() => set('EndTime')('')}>{w.noEnd}</button><label className="mk-till"><span>{w.ends}</span><input type="time" value={end} disabled={working} onChange={(e) => set('EndTime')(e.target.value)} /></label></div></Ask>}
        </>}
        {part === 'place' && <>
          <Ask name={w.how} wrong={say('attendance')} group><Few id={eventFieldId('attendance')} label={w.how} value={come} disabled={working} onPick={(v) => set('Attendance')(v)} options={[{ value: 'IN_PERSON', label: w.here, note: w.hereLine, sign: 'pin' }, { value: 'STREAM_ONLY', label: w.live, note: w.liveLine, sign: 'live' }]} /></Ask>
          {come === 'IN_PERSON' && <><Ask name={w.venue} wrong={say('venueName')}><input id={eventFieldId('venueName')} className="mk-big" value={venue} disabled={working} placeholder={w.venueLike} aria-invalid={!!say('venueName')} onChange={(e) => set('VenueName')(e.target.value.replace(/,/g, ''))} /></Ask>
            <div className="mk-two"><Ask name={w.city} wrong={say('city')}><input id={eventFieldId('city')} value={city} disabled={working} placeholder={w.cityLike} aria-invalid={!!say('city')} onChange={(e) => set('City')(e.target.value.replace(/,/g, ''))} /></Ask>
              <Ask name={w.street} free><input value={get('Address')} disabled={working} placeholder={w.streetLike} onChange={(e) => set('Address')(e.target.value.replace(/,/g, ''))} /></Ask></div>
            <Ask name={w.country} free><input value={get('Country') || (make ? c.profile?.country ?? '' : '')} disabled={working} onChange={(e) => set('Country')(e.target.value.replace(/,/g, ''))} /></Ask></>}
        </>}
        {part === 'guests' && <>
          <Ask name={invite} wrong={say('wishInvites') && word(w.need.wishInvites)} group><Few id="wish-invites-field" label={invite} value={wishes === null || wishes === undefined ? null : wishes ? 'yes' : 'no'} disabled={working} onPick={(v) => set('WishInvites')(v === 'yes')} options={[{ value: 'yes', label: w.wishesYes, note: w.wishesYesLine, sign: 'gift' }, { value: 'no', label: w.wishesNo, note: word(w.wishesNoLine) }]} /></Ask>
          <Ask name={w.about} free><textarea rows={3} value={get('Description')} disabled={working} placeholder={w.aboutLike} onChange={(e) => set('Description')(e.target.value)} /></Ask>
          <div className="mk-two"><Ask name={w.limit} hint={w.limitLine} free><input inputMode="numeric" value={get('MaxGuests') === '0' ? '' : get('MaxGuests')} disabled={working} placeholder={w.noLimit} onChange={(e) => set('MaxGuests')(e.target.value.replace(/\D/g, ''))} /></Ask>
            <Ask name={w.host} free><input value={get('Organizer')} disabled={working} placeholder={w.hostLike} onChange={(e) => set('Organizer')(e.target.value)} /></Ask></div>
          <Ask name={w.tags} free group><div className="mk-tags">{tags.map((x) => <button key={x} type="button" className="ln-chip" disabled={working} aria-label={w.drop(x)} onClick={() => set('Tags')(tags.filter((y) => y !== x))}>{x}<Sign name="cross" size={14} /></button>)}
            <input value={tag} aria-label={w.tags} disabled={working} placeholder={tags.length ? w.add : w.tagsLike} onChange={(e) => setTag(e.target.value)} onBlur={addTag} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); e.stopPropagation(); addTag(); } }} /></div></Ask>
        </>}
        {part === 'price' && <>
          <div className="mk-price"><Ask name={w.fee} wrong={say('price') ?? (need.price && price !== '' ? need.price : null)}><input id={eventFieldId('price')} inputMode="numeric" className="mk-sum" value={price.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',')} disabled={working} placeholder="0" aria-invalid={!!need.price && price !== ''} onChange={(e) => set('Price')(e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ','))} /></Ask>
            <Ask name={w.money}><select data-money="" value={money} disabled={working} onChange={(e) => set('PriceCurrency')(e.target.value)}>{((c.currencyOptions ?? []) as { value: string }[]).map((o) => <option key={o.value} value={o.value}>{o.value}</option>)}</select></Ask></div>
          <Ask name={w.group} wrong={say('group')} hint={sum > 0 && Number(group) > 0 ? w.groupSum(size, priced(Math.round(sum * (1 - Number(group) / 100)) * size, money, language)) : w.groupLine(size)} group>
            <Few look="chips" label={w.group} value={group || null} disabled={working} onPick={(v) => set('GroupDiscount')(v)} options={[...new Set(['0', '10', '20', '30', '50', ...(group ? [group] : [])])].sort((a, b) => Number(a) - Number(b)).map((n) => ({ value: n, label: n === '0' ? w.none : w.off(Number(n)) }))} /></Ask>
          <details className="mk-more"><summary>{w.places}</summary><div data-translate=""><LocationRulesField geo={make ? c.geoCreate : c.geoEdit} currencies={c.currencyChoices ?? []} disabled={working || (!make && !c.editRulesLoaded)} id={`${pre}-geo-rules`} /></div></details>
        </>}
        {part === 'who' && <Who c={c} make={make} who={who} past={c.pastPhotographers ?? []} disabled={working} choose={(id) => set('PhotographerId')(id)} />}
      </div>
    </Making>
  );
}

function Face({ p }: { p: Person }) {
  const [gone, setGone] = useState(false);
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="mk-face" aria-hidden="true">{p.image && !gone ? <img src={p.image} alt="" loading="lazy" onError={() => setGone(true)} /> : named(p.name).slice(0, 1)}</span>;
}

/** Who takes the photos: somebody known, somebody new, or whoever answers. For a chosen person also the package and how much is paid first. */
function Who({ c, make, who, past, disabled, choose }: { c: Ctl; make: boolean; who: Person | null; past: Person[]; disabled: boolean; choose: (id: string) => void }) {
  const w = useMakeWords().event, { t, language } = useLanguage(), [way, setWay] = useState<'known' | 'invite' | null>(null), [find, setFind] = useState(''), [mail, setMail] = useState(''), [sending, setSending] = useState(false), [failed, setFailed] = useState(''), packs = (c.photographerPackages ?? []) as Pack[];
  useEffect(() => { setWay(null); }, [who?.id]);
  const invite = async () => {
    setSending(true); setFailed('');
    try {
      const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/customer/photographers/invite?email=${encodeURIComponent(mail.trim())}`, { method: 'POST' }), body = await res.json().catch(() => null);
      if (!res.ok || !body || body.action === 0) throw new Error(body?.message || 'Failed to send invitation. Please try again.');
      setMail(''); setWay(null); if (make) c.setShowCreateModal(false); c.setShowInviteSuccessModal(true);
    } catch (e) { setFailed(t((e as Error).message)); } finally { setSending(false); }
  };
  if (who && !way) return (
    <>
      <div className="mk-who"><Face p={who} /><p><b>{named(who.name)}</b>{who.speciality && <span>{t(who.speciality)}</span>}</p><button type="button" className="ln-text" disabled={disabled} onClick={() => { if (make) choose(''); else setWay('known'); }}>{w.another}</button></div>
      {make && <Ask name={w.pack} wrong={c.packagesError ? t(c.packagesError) : null} hint={c.packagesLoading ? w.packsWait : !packs.length ? w.packsNone : undefined} group>{packs.length > 0 && <div className="mk-packs"><Few label={w.pack} value={c.createPackageId || null} disabled={disabled} onPick={(v) => c.setCreatePackageId(v)} options={packs.map((p) => ({ value: p.id, label: <>{p.packageName}<em>{priced(p.price, p.currencyAbbreviation ?? null, language)}</em></>, note: <>{w.packHas(p.durationHours, p.includedPhotos, p.includedVideos)}{p.description && <q>{p.description}</q>}</> }))} /></div>}</Ask>}
      {make && c.createPackageId && <Ask name={w.pay} group><Few look="chips" label={w.pay} value={c.createEscrowPercentage} disabled={disabled} onPick={(v) => c.setCreateEscrowPercentage(v)} options={([50, 70, 100] as const).map((n) => ({ value: n, label: n === 100 ? w.payAll : w.payPart(n) }))} /></Ask>}
    </>
  );
  const some = past.filter((p) => p.name.toLowerCase().includes(find.trim().toLowerCase())), site = process.env.NEXT_PUBLIC_LANDING_URL;
  return (
    <>
      <div className="mk-cards mk-doors">
        {make && <button type="button" className="mk-card" disabled={disabled} onClick={() => { c.setShowCreateModal(false); c.setShowHybridWizard(true); }}><Sign name="live" size={24} /><span><b>{w.ask}</b><small>{w.askLine}</small></span></button>}
        <button type="button" className="mk-card" aria-expanded={way === 'known'} disabled={disabled} onClick={() => setWay(way === 'known' ? null : 'known')}><Sign name="people" size={24} /><span><b>{w.known}</b><small>{w.knownLine}</small></span></button>
        <a className="mk-card" href={`${site}/user/photographers`} target="_blank" rel="noopener noreferrer"><Sign name="search" size={24} /><span><b>{w.find}</b><small>{w.findLine}</small></span></a>
        {make && <button type="button" className="mk-card" aria-expanded={way === 'invite'} disabled={disabled} onClick={() => setWay(way === 'invite' ? null : 'invite')}><Sign name="chat" size={24} /><span><b>{w.invite}</b><small>{w.inviteLine}</small></span></button>}
      </div>
      {way === 'known' && (past.length ? <div className="mk-field">{past.length > 5 && <input type="search" value={find} aria-label={w.search} placeholder={w.search} onChange={(e) => setFind(e.target.value)} />}
        <ul className="mk-people">{some.map((p) => <li key={p.id}><button type="button" disabled={disabled} aria-pressed={p.id === who?.id} onClick={() => { choose(p.id); setWay(null); }}><Face p={p} /><span><b>{named(p.name)}</b>{p.speciality && <small>{t(p.speciality)}</small>}</span></button></li>)}</ul>{!some.length && <small>{w.nobody}</small>}</div> : <p className="mk-tip">{w.noKnown}</p>)}
      {way === 'invite' && <div className="mk-mail"><Ask name={w.email} wrong={failed}><input type="email" value={mail} disabled={sending} autoFocus onChange={(e) => { setMail(e.target.value); setFailed(''); }} /></Ask><button type="button" className="ln-btn ln-btn-navy" disabled={sending || !/^\S+@\S+\.\S+$/.test(mail.trim())} onClick={() => void invite()}>{sending ? w.sending : w.send}</button></div>}
    </>
  );
}
