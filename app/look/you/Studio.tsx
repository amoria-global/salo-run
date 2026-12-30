'use client';
/**
 * The photographer's own page: how clients see them, and beside it everything they can tell about themselves. What is saved, what waits for our
 * team, who may change it and whether somebody is shown to clients are answers of usePhotographerProfile and of the server (JourneyCard).
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import ApprovalPendingModal from '@/app/components/ApprovalPendingModal';
import GeoPricingManager from '@/app/components/GeoPricingManager';
import JourneyCard from '@/app/components/JourneyCard';
import KycVerificationModal from '@/app/components/KycVerificationModal';
import ServiceAreaPanel from '@/app/components/ServiceAreaPanel';
import { fmtDay } from '@/app/components/glass/format';
import { MatchingProfileCard } from '@/app/components/hybrid/MatchingProfile';
import PhotographerPackagesManager from '@/app/components/packages/PhotographerPackagesManager';
import InternationalPhoneInput from '@/app/components/phone/InternationalPhoneInput';
import { PickOrType, SuggestionChips } from '@/app/components/profile/SuggestControls';
import type { PhotographerProfileController } from '@/app/components/profile/usePhotographerProfile';
import { useLanguage } from '@/app/context/LanguageContext';
import { guardImageInput } from '@/app/lib/imageQuality';
import { mustFinish } from '@/app/lib/journey';
import { fetchPublicProfileUrl } from '@/app/lib/publicProfileLink';
import { normalizeImageUrl } from '@/lib/api';
import { Choice, Sure, Top } from '../kit';
import { Pen, Sign, named } from '../parts';
import { Stars } from '../people/Crew';
import { Face } from '../talk/Inbox';
import { useThemeNow } from '../theme';
import { useStudioWords } from './studioWords';
import { useYouWords } from './words';
import './you.css';
import './studio.css';

type C = PhotographerProfileController; type Tab = 'overview' | 'portfolio' | 'experience' | 'packages'; type Part = Tab | 'basic';
const TONGUES = [['EN', 'English'], ['FR', 'French'], ['RW', 'Kinyarwanda'], ['SWA', 'Swahili'], ['SPA', 'Spanish'], ['CHI', 'Chinese']];
/** The fields "Save" sends; working days, projects and jobs have a save of their own. */
const snapOf = (c: C) => JSON.stringify([c.basicInfo.username, c.basicInfo.fullName, c.basicInfo.specialty, c.basicInfo.address, c.phoneValue?.digits ?? null, c.overviewData.specialties, c.overviewData.spokenLanguages, c.portfolioData.beliefs]);

function Fld({ label, note, bad, children, id }: { label: string; note?: ReactNode; bad?: string; children: ReactNode; id?: string }) {
  const { t } = useLanguage();
  return <div className="fld"><label htmlFor={id}>{label}</label>{children}{bad ? <small className="fld-bad" role="alert">{t(bad)}</small> : note && <small>{note}</small>}</div>;
}
const Waits = ({ c, field }: { c: C; field: string }) => { const s = useStudioWords(); return c.isAccountAccepted && c.getFieldPendingChanges(field).length > 0 ? <span className="kt-state" data-tone="wait">{s.waits}</span> : null; };

export default function Studio({ ctl: c }: { ctl: C }) {
  const s = useStudioWords(), w = useYouWords(), { t } = useLanguage(), tab = c.activeTab as Tab, may = c.canEditProfile, [page, setPage] = useState(''), [before, setBefore] = useState<{ snap: string; basic: C['basicInfo']; over: C['overviewData']; port: C['portfolioData'] } | null>(null), [fresh, setFresh] = useState(0), saving = useRef(false), { isEditEnabled, setIsEditEnabled, isSavingAll, user } = c;
  useEffect(() => { if (may && !isEditEnabled) setIsEditEnabled(true); }, [may, isEditEnabled, setIsEditEnabled]);
  useEffect(() => { let on = true; fetchPublicProfileUrl(user).then((u) => on && setPage(u), () => {}); return () => { on = false; }; }, [user]);
  // After a save that went through, what is on the screen is what is kept. A refused one leaves everything to try again.
  const refused = c.toasts.some((x) => x.type === 'error'), touch = () => { if (!before) setBefore({ snap: snapOf(c), basic: c.basicInfo, over: c.overviewData, port: c.portfolioData }); };
  useEffect(() => { if (saving.current && !isSavingAll && !refused) setBefore(null); saving.current = isSavingAll; }, [isSavingAll, refused]);
  const dirty = !!before && before.snap !== snapOf(c), can = may && !isSavingAll && (dirty || !c.isAccountAccepted), full = c.profileCompletion, word = isSavingAll ? w.saving : !c.isAccountAccepted ? s.submit : w.save;
  const undo = () => { if (!before) return; c.setBasicInfo((p) => ({ ...before.basic, availability: p.availability })); c.setOverviewData(before.over); c.setPortfolioData((p) => ({ ...p, beliefs: before.port.beliefs })); c.setPhoneValue(null); setFresh((n) => n + 1); setBefore(null); };
  const jump = (to: Part) => { c.setMissingFieldsOverlayDismissed(true); c.setActiveTab(to === 'basic' ? 'overview' : to); window.setTimeout(() => document.getElementById('st-form')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); };
  const jobs = c.experienceData.experiences, need = ([[!c.profileImage, s.need.photo, 'basic'], [!c.basicInfo.fullName || !c.basicInfo.phoneNumber || !c.basicInfo.address, s.need.basic, 'basic'], [c.overviewData.specialties.length < 2, s.need.kinds, 'overview'], [!c.overviewData.spokenLanguages.length, s.need.tongues, 'overview'], [!c.portfolioData.projects.length, s.need.work, 'portfolio'], [!jobs.some((e) => e.description.length > 50), s.need.jobs, 'experience'], [!c.hasActivePackage, s.need.prices, 'packages']] as [boolean, string, Part][]).filter(([x]) => x);
  return (
    <>
      <main className="ln kt" data-no-translate=""><div className="ln-in">
        <Top title={s.title} line={s.line}>{page && <a className="ln-btn ln-btn-line" href={page} target="_blank" rel="noopener noreferrer">{s.see}</a>}</Top>
        {!may && <p className="kt-note" role="alert">{s.viewOnly}</p>}{c.showDraftRestoredNotice && <p className="kt-good" role="status">{s.draft}</p>}
        <JourneyCard user={user} />
        {c.isAccountAccepted && c.pendingChanges.length > 0 && <p className="kt-note" role="status">{s.pending(c.pendingChanges.length)}</p>}
        {full < 100 && <section className="st-need" aria-labelledby="st-n"><span className="stub-ring" style={{ '--p': full / 100 } as CSSProperties} role="img" aria-label={`${full}%`}><b>{full}</b></span><div><h2 id="st-n">{s.missing}</h2><div className="ln-chips">{need.map(([, say, to]) => <button key={say} type="button" className="ln-chip" onClick={() => jump(to)}>{say}</button>)}</div></div></section>}
        <fieldset className="st" disabled={!may}><Seen c={c} />
          <div id="st-form"><Choice value={tab} onChange={(k) => c.setActiveTab(k)} label={s.which} options={(['overview', 'portfolio', 'experience', 'packages'] as const).map((k) => [k, s.tabs[k]])} />
            {tab === 'overview' && <About c={c} touch={touch} fresh={fresh} />}{tab === 'portfolio' && <Works c={c} />}{tab === 'experience' && <Jobs c={c} />}
            {tab === 'packages' && <div className="tm st-packs" data-translate=""><PhotographerPackagesManager currencies={c.currencies} canEdit={may} onOpenGeoPricing={(p) => c.setGeoPkg(p)} onPackagesChanged={c.refreshUserProfile} /></div>}
            {tab === 'overview' && <div className="me-save" data-on={dirty || undefined}><span role="status">{dirty ? w.changed : ''}</span>{dirty && <button type="button" className="ln-btn ln-btn-line" disabled={isSavingAll} onClick={undo}>{w.undo}</button>}<button type="button" className="ln-btn ln-btn-pink" disabled={!can} onClick={() => void c.handleSaveAllChanges()}>{word}</button></div>}
          </div></fieldset>
      </div></main>
      <div className="ln st-says" aria-live="polite" data-no-translate="">{c.toasts.map((x) => <p key={x.id} role={x.type === 'error' ? 'alert' : 'status'} data-bad={x.type === 'error' || undefined}><Sign name={x.type === 'error' ? 'help' : 'check'} size={20} />{t(x.message)}<button type="button" className="kt-round" aria-label={w.close} onClick={() => c.dismissToast(x.id)}><Sign name="cross" size={17} /></button></p>)}</div>
      <ApprovalPendingModal isOpen={c.showApprovalModal} waiting={!mustFinish(user)} onClose={() => c.setShowApprovalModal(false)} />
      <KycVerificationModal isOpen={c.showKycModal} onClose={() => c.setShowKycModal(false)} onSuccess={() => { c.setShowKycModal(false); void c.refreshUserProfile(); }} colors={c.colors} actualTheme={c.actualTheme} />
      <GeoPricingManager open={!!c.geoPkg} onClose={() => c.setGeoPkg(null)} kind="package" targetId={c.geoPkg?.id ?? ''} name={c.geoPkg?.name} />
      {c.packageToRemove && <Sure bad title={s.gone(named(c.packageToRemove.packageName))} line={s.packGone} yes={s.remove} onNo={() => c.setPackageToRemove(null)} onYes={() => { void c.removePackage(c.packageToRemove!.id); c.setPackageToRemove(null); }} />}
    </>
  );
}

/** The card a client meets. Pressing a picture changes it. */
function Seen({ c }: { c: C }) {
  const { profileInputRef, bannerInputRef } = c, s = useStudioWords(), m = useYouWords().me, { t, language } = useLanguage(), u = c.user, reviews = u?.reviews ?? [], name = named(c.basicInfo.username || c.basicInfo.fullName), kyc = u?.kycStatus as string | undefined, ask = kyc && kyc !== 'APPROVED' && u?.customerType !== 'Viewer' ? m.kyc[kyc] ?? m.kyc.NONE : null;
  return (
    <aside className="st-seen"><input type="file" ref={profileInputRef} onChange={guardImageInput(c.handleProfileImageUpload, 'profile')} accept="image/*" hidden /><input type="file" ref={bannerInputRef} onChange={guardImageInput(c.handleBannerImageUpload, 'cover')} accept="image/*" hidden />
      <button type="button" className="st-cover" onClick={() => bannerInputRef.current?.click()} aria-label={s.cover}>{c.bannerImage &&
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.bannerImage} alt="" />}<span aria-hidden="true"><Sign name="camera" size={20} /></span></button>
      <button type="button" className="st-face" onClick={() => profileInputRef.current?.click()} aria-label={c.profileImage ? m.photo : m.add}><Face name={name || '?'} src={c.profileImage} size={104} /><span aria-hidden="true"><Sign name="camera" size={20} /></span></button>
      <h2>{name || m.name}</h2><p>{[t(c.basicInfo.specialty), c.basicInfo.address].filter(Boolean).join(', ')}</p>
      <p className="crew-stars">{u?.rating && reviews.length ? <><Stars n={u.rating} /><b>{u.rating.toFixed(1)}</b></> : s.noStars}</p>{kyc === 'APPROVED' && <p className="st-ok"><Sign name="check" size={18} />{m.checked}</p>}
      <dl className="kt-facts">{!!u?.completedEvents && <div><dt>{s.done}</dt><dd>{u.completedEvents}</dd></div>}{typeof u?.acceptanceRate === 'number' && <div><dt>{s.yes}</dt><dd>{u.acceptanceRate}%{!!u.respondedBookings && <small>{s.yesOf(u.acceptedBookings ?? 0, u.respondedBookings)}</small>}</dd></div>}{u?.joinedFrom && <div><dt>{m.since}</dt><dd>{new Date(u.joinedFrom).toLocaleDateString(language, { month: 'long', year: 'numeric' })}</dd></div>}</dl>
      {ask && <section className="me-kyc"><h2><Pen text={ask[0]} brand={false} /></h2><p>{ask[1]}</p>{ask[2] && <button type="button" className="ln-btn ln-btn-navy" onClick={() => c.setShowKycModal(true)}>{ask[2]}</button>}</section>}
      {reviews.length > 0 && <section><h3>{s.said}</h3><ul className="st-reviews">{reviews.slice(0, 5).map((r) => { const who = named(`${r.reviewer?.firstName ?? ''} ${r.reviewer?.lastName ?? ''}`); return <li key={r.id}><Face name={who || '?'} src={normalizeImageUrl(r.reviewer?.profilePicture) || null} size={40} /><div><b>{who}</b><p className="crew-stars"><Stars n={Number(r.rating) || 0} /><small>{fmtDay(r.createdAt, language)}</small></p>{r.review && <p>{r.review}</p>}</div></li>; })}</ul></section>}
    </aside>
  );
}

function About({ c, touch, fresh }: { c: C; touch: () => void; fresh: number }) {
  const s = useStudioWords(), m = useYouWords().me, { t, language } = useLanguage(), dark = useThemeNow() === 'dark', phone = useRef<HTMLDivElement>(null), b = c.basicInfo, set = (x: Partial<typeof b>) => { touch(); c.setBasicInfo((p) => ({ ...p, ...x })); };
  // Days are named by the calendar of the reader; the server keeps the English ones.
  const dayName = (i: number) => new Date(2024, 0, 1 + i).toLocaleDateString(language, { weekday: 'long' });
  return (
    <>
      <section id="profile-basic-info-section"><h2><Pen text={s.who} brand={false} /></h2>
        <Fld id="st-u" label={s.user} note={s.userNote} bad={c.validationErrors.username}><input id="st-u" value={b.username || ''} maxLength={40} autoComplete="nickname" aria-invalid={!!c.validationErrors.username} onChange={(e) => { touch(); c.handleUsernameChange(e.target.value); }} /></Fld>
        <Fld id="st-n1" label={s.real} note={s.realNote} bad={c.validationErrors.fullName}><input id="st-n1" value={b.fullName} autoComplete="name" aria-invalid={!!c.validationErrors.fullName} onChange={(e) => { touch(); c.handleFullNameChange(e.target.value); }} /></Fld>
        <div className="kt-two"><Fld id="st-k" label={s.kind}><select id="st-k" value={b.specialty} onChange={(e) => set({ specialty: e.target.value as typeof b.specialty })}><option value="Photographer">{t('Photographer')}</option><option value="Videographer">{t('Videographer')}</option></select></Fld><Fld id="st-c" label={s.city}><span data-translate=""><PickOrType id="st-c" value={b.address} options={c.workingAreaChoices} placeholder="" typePlaceholder="Kigali, Rwanda" onChange={(v) => set({ address: v })} /></span></Fld></div>
        <div className="fld" ref={phone}><span>{m.phone}</span><InternationalPhoneInput key={`${c.savedPhone.country?.iso2 ?? 'none'}-${c.savedPhone.nsn}-${fresh}`} defaultIso2={c.savedPhone.country?.iso2} initialNsn={c.savedPhone.nsn} dark={dark} ariaLabel={m.phone} onChange={(v) => { if (phone.current?.contains(document.activeElement)) touch(); c.setPhoneValue(v); }} /></div>
        <Fld id="st-e" label={m.email} note={m.emailNote}><input id="st-e" value={b.email} readOnly aria-readonly="true" /></Fld></section>
      <section aria-labelledby="st-kinds"><h2 id="st-kinds"><Pen text={s.kinds} brand={false} /> <Waits c={c} field="specialties" /></h2><p>{s.kindsNote}</p><div className="ln-chips">{c.availableSpecialties.map((x) => <button key={x.id} type="button" className="ln-chip" aria-pressed={c.overviewData.specialties.includes(x.id)} onClick={() => { touch(); c.toggleSpecialty(x.id); }}>{t(x.name)}</button>)}</div></section>
      <section aria-labelledby="st-tongues"><h2 id="st-tongues"><Pen text={s.tongues} brand={false} /></h2><div className="ln-chips">{TONGUES.map(([k, n]) => <button key={k} type="button" className="ln-chip" aria-pressed={c.overviewData.spokenLanguages.includes(k)} onClick={() => { touch(); c.toggleSpokenLanguage(k); }}>{t(n)}</button>)}</div></section>
      <section aria-labelledby="st-days"><h2 id="st-days"><Pen text={s.days} brand={false} /></h2><p>{s.daysNote}</p>
        <ul className="st-days">{c.daysOfWeek.map((day, i) => { const d = b.availability?.[day] || c.defaultAvailability[day], put = (x: Partial<typeof d>) => c.setBasicInfo((p) => ({ ...p, availability: { ...p.availability, [day]: { ...(p.availability?.[day] ?? d), ...x } } })), n = dayName(i); return (
          <li key={day}><label className="sw"><span><b>{n}</b></span><input type="checkbox" role="switch" checked={d.enabled} onChange={(e) => put({ enabled: e.target.checked })} /></label>{d.enabled ? <div><select aria-label={s.from(n)} value={d.startTime} onChange={(e) => put({ startTime: e.target.value })}>{!c.timeOptions.includes(d.startTime) && <option>{d.startTime}</option>}{c.timeOptions.map((x) => <option key={x}>{x}</option>)}</select><span aria-hidden="true">{s.to}</span><select aria-label={s.until(n)} value={d.endTime} onChange={(e) => put({ endTime: e.target.value })}>{!c.timeOptions.includes(d.endTime) && <option>{d.endTime}</option>}{c.timeOptions.map((x) => <option key={x}>{x}</option>)}</select></div> : <p>{s.off}</p>}</li>); })}</ul>
        <button type="button" className="ln-btn ln-btn-navy" disabled={c.isSavingAvailability} onClick={() => void c.handleSaveAvailability()}>{c.isSavingAvailability ? s.savingDays : s.saveDays}</button></section>
      <section className="tm" data-translate=""><ServiceAreaPanel /></section><section className="tm" id="matching" data-translate=""><MatchingProfileCard /></section>
    </>
  );
}

function Works({ c }: { c: C }) {
  const { projectImageInputRef } = c, s = useStudioWords(), w = useYouWords(), [gone, setGone] = useState<{ id: string; title: string } | null>(null), wait = c.getFieldPendingChanges('projects').filter((x) => x.changeType === 'ADD' && x.payload), list = c.portfolioData.projects;
  return (
    <section aria-labelledby="st-w"><header className="hm-head"><h2 id="st-w"><Pen text={s.works} brand={false} /> <Waits c={c} field="projects" /></h2><button type="button" className="ln-btn ln-btn-pink" onClick={c.addProject}>{s.addWork}</button></header><p>{s.worksNote}</p>
      <input type="file" ref={projectImageInputRef} onChange={guardImageInput(c.handleProjectImageUpload, 'delivery')} accept="image/*" hidden />
      <ul className="st-works">{list.map((p) => (
        <li key={p.id}><button type="button" className="st-shot" onClick={() => { c.setEditingProjectId(p.id); projectImageInputRef.current?.click(); }} aria-label={p.image ? s.change : s.pick}>{p.image ?
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt="" loading="lazy" /> : <b>{s.pick}</b>}<span aria-hidden="true"><Sign name="camera" size={20} /></span></button>
          <Fld id={`w${p.id}`} label={s.workName}><span data-translate=""><PickOrType id={`w${p.id}`} value={p.title} options={c.suggestionSet.projectTitles} placeholder="" onChange={(v) => c.updateProject(p.id, 'title', v)} /></span></Fld>
          <Fld id={`y${p.id}`} label={s.year}><select id={`y${p.id}`} value={p.year} onChange={(e) => c.updateProject(p.id, 'year', e.target.value)}><option value="" />{c.yearOptions.map((y) => <option key={y}>{y}</option>)}</select></Fld>
          <Fld id={`d${p.id}`} label={s.few}><input id={`d${p.id}`} value={p.description} onChange={(e) => c.updateProject(p.id, 'description', e.target.value)} /><span data-translate=""><SuggestionChips suggestions={c.suggestionSet.projectDescriptions} value={p.description} onChange={(v) => c.updateProject(p.id, 'description', v)} className="ln-chip" activeClassName="ln-chip" /></span></Fld>
          <div className="ln-acts"><button type="button" className="ln-btn ln-btn-2 ln-btn-navy" disabled={c.savingProject === p.id || !p.title} onClick={() => void c.addProjectToAPI(p).then((ok) => { if (ok) c.showToast('success', 'Project saved successfully'); })}>{c.savingProject === p.id ? w.saving : w.save}</button><button type="button" className="ln-text" onClick={() => setGone({ id: p.id, title: p.title })}>{s.remove}</button></div></li>))}
        {wait.map((x) => { let d: { title?: string; year?: string; description?: string } = {}; try { d = JSON.parse(x.payload || '{}'); } catch { /* shown without its words */ } return <li key={x.id} data-wait="">{x.imageData && <span className="st-shot">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={normalizeImageUrl(`/uploads/photographer/projects/images/${x.imageData}`)} alt="" loading="lazy" /></span>}<h3>{named(d.title)}</h3><p>{[d.year, d.description].filter(Boolean).join(', ')}</p><p className="kt-state" data-tone="wait">{s.waits}</p></li>; })}</ul>
      {!list.length && !wait.length && <p className="hm-quiet">{s.noWorks}</p>}
      {gone && <Sure bad title={s.gone(named(gone.title))} line={s.goneLine} yes={s.remove} onNo={() => setGone(null)} onYes={() => { void c.removeProject(gone.id); setGone(null); }} />}</section>
  );
}

function Jobs({ c }: { c: C }) {
  const s = useStudioWords(), w = useYouWords(), [gone, setGone] = useState<{ id: string; title: string } | null>(null), wait = c.getPendingAddItems('workExperiences'), list = c.experienceData.experiences;
  return (
    <section aria-labelledby="st-j"><header className="hm-head"><h2 id="st-j"><Pen text={s.jobs} brand={false} /> <Waits c={c} field="workExperiences" /></h2><button type="button" className="ln-btn ln-btn-pink" onClick={c.addExperience}>{s.addJob}</button></header><p>{s.jobsNote}</p>
      <ul className="st-jobs">{list.map((x) => { const put = (k: Parameters<typeof c.updateExperience>[1]) => (v: string) => c.updateExperience(x.id, k, v); return (
        <li key={x.id}><h3>{named(x.position) || s.newJob}</h3><div className="kt-two"><Fld id={`p${x.id}`} label={s.role}><span data-translate=""><PickOrType id={`p${x.id}`} value={x.position} options={c.suggestionSet.experienceRoles} placeholder="" onChange={put('position')} /></span></Fld><Fld id={`c${x.id}`} label={s.with}><span data-translate=""><PickOrType id={`c${x.id}`} value={x.company} options={c.experienceCompanies} placeholder="" onChange={put('company')} /></span></Fld></div>
          <Fld id={`l${x.id}`} label={s.where}><span data-translate=""><PickOrType id={`l${x.id}`} value={x.location} options={c.cityNames} placeholder="" onChange={put('location')} /></span></Fld>
          <div className="kt-two"><Fld id={`a${x.id}`} label={s.start}><select id={`a${x.id}`} value={x.startDate} onChange={(e) => put('startDate')(e.target.value)}><option value="" />{c.yearOptions.map((y) => <option key={y}>{y}</option>)}</select></Fld><Fld id={`z${x.id}`} label={s.end}><select id={`z${x.id}`} value={x.endDate} onChange={(e) => put('endDate')(e.target.value)}><option value="" />{c.yearOptionsWithPresent.map((y) => <option key={y} value={y}>{y === 'Present' ? s.now : y}</option>)}</select></Fld></div>
          <Fld id={`e${x.id}`} label={s.what} note={x.description.length > 50 ? undefined : s.fifty(x.description.length)}><textarea id={`e${x.id}`} rows={3} value={x.description} onChange={(e) => put('description')(e.target.value)} /><span data-translate=""><SuggestionChips suggestions={c.suggestionSet.experienceDescriptions} value={x.description} onChange={put('description')} className="ln-chip" activeClassName="ln-chip" /></span></Fld>
          <div className="ln-acts"><button type="button" className="ln-btn ln-btn-2 ln-btn-navy" disabled={c.savingExperience === x.id || !x.position || !x.company} onClick={() => void c.saveExperienceToAPI(x)}>{c.savingExperience === x.id ? w.saving : w.save}</button><button type="button" className="ln-text" onClick={() => setGone({ id: x.id, title: x.position })}>{s.remove}</button></div></li>); })}
        {wait.map((x) => <li key={x._pendingId} data-wait=""><h3>{named(x.position)}</h3><p>{[x.company, x.location, x.startDate && `${x.startDate} ${s.to} ${!x.endDate || x.endDate === 'Present' ? s.now : x.endDate}`].filter(Boolean).join(', ')}</p><p className="kt-state" data-tone="wait">{s.waits}</p></li>)}</ul>
      {!list.length && !wait.length && <p className="hm-quiet">{s.noJobs}</p>}
      {gone && <Sure bad title={s.gone(named(gone.title))} line={s.goneLine} yes={s.remove} onNo={() => setGone(null)} onYes={() => { void c.removeExperience(gone.id); setGone(null); }} />}</section>
  );
}
