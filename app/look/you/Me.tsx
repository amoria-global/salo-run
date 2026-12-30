'use client';
/**
 * The profile of a client and of an organizer: a card with a face, and beside it what stands on it. Every field can be typed in at once; what
 * is saved, checked and sent is decided in useClientProfile and useCoordinatorProfile.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { eastAfricanCountries } from '@/app/components/CountrySelect';
import type { ProfileCtl } from '@/app/components/glass/pages/GlassClientProfile';
import InternationalPhoneInput from '@/app/components/phone/InternationalPhoneInput';
import type { CoordinatorProfileController } from '@/app/components/profile/useCoordinatorProfile';
import { useLanguage } from '@/app/context/LanguageContext';
import { guardImageInput } from '@/app/lib/imageQuality';
import { Top } from '../kit';
import { Pen, Sign, named } from '../parts';
import { useThemeNow } from '../theme';
import { useYouWords } from './words';
import './you.css';

export const BUSINESS_TYPES = ['Event Management Company', 'Concert & Festival Organizer', 'Wedding & Ceremony Planner', 'Corporate Event Agency', 'Sports & Entertainment Venue', 'Theater & Performing Arts', 'Nightclub & Lounge', 'Music Production Company', 'Film & Media Production', 'Broadcasting & Streaming Service', 'Artist Management Agency', 'Talent & Booking Agency', 'PR & Marketing Agency', 'Hotel & Hospitality', 'Conference & Convention Center', 'Religious Organization', 'Non-Profit & Charity', 'Educational Institution', 'Government Agency', 'Other'];

export default function Me({ ctl, role, modals, business }: { ctl: ProfileCtl & { savedAt?: number }; role: 'client' | 'event-coordinator'; modals: ReactNode; business?: CoordinatorProfileController }) {
  const { profileInputRef, ...c } = ctl, w = useYouWords(), m = w.me, { t, language } = useLanguage(), dark = useThemeNow() === 'dark', phone = useRef<HTMLDivElement>(null), f = c.formData, [before, setBefore] = useState<{ form: typeof f; snap: string } | null>(null), [done, setDone] = useState(false);
  const snap = () => JSON.stringify([f, c.phoneValue?.digits ?? null]), dirty = !!before && before.snap !== snap(), touch = () => { setDone(false); if (!before) setBefore({ form: f, snap: snap() }); };
  // The older pages have a switch before anything can be typed. Here it is always on; the server still decides what may change.
  const { isEditEnabled, setIsEditEnabled, isSaving } = c;
  useEffect(() => { if (!isEditEnabled) setIsEditEnabled(true); }, [isEditEnabled, setIsEditEnabled]);
  useEffect(() => { if (c.savedAt) { setBefore(null); setDone(true); } }, [c.savedAt]);
  const put = (k: Parameters<typeof c.handleInputChange>[0], v: string) => { touch(); c.handleInputChange(k, v); }, set = (x: Partial<typeof f>) => { touch(); c.setFormData((p) => ({ ...p, ...x })); };
  const provinces = c.rwandaProvinces as Record<string, string[]>, home = f.country === 'Rwanda', kyc = c.user?.kycStatus as string | undefined, ask = kyc !== 'APPROVED' && !!kyc && c.user?.customerType !== 'Viewer' ? m.kyc[kyc] ?? m.kyc.NONE : null, since = c.user?.joinedFrom ? new Date(c.user.joinedFrom).toLocaleDateString(language, { month: 'long', year: 'numeric' }) : '';
  const err = (k: string) => (c.validationErrors as Record<string, string | undefined>)[k], field = (label: string, input: ReactNode, note?: string, bad?: string) => <label className="fld">{label}{input}{bad ? <small className="fld-bad" role="alert">{t(bad)}</small> : note && <small>{note}</small>}</label>;
  return (
    <>
      <main className="ln kt" data-no-translate=""><div className="ln-in"><Top title={m.title} line={m.line} />
        <div className="me">
          <aside><div className="hm-card me-card" data-metal="navy"><i aria-hidden="true" />
            <button type="button" className="me-face" disabled={c.isUploadingImage} onClick={() => profileInputRef.current?.click()} aria-label={c.profileImage ? m.photo : m.add}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.profileImage ? <img src={c.profileImage} alt="" /> : <b aria-hidden="true">{(f.fullName || '?').charAt(0).toUpperCase()}</b>}<span aria-hidden="true"><Sign name="camera" size={22} /></span></button>
            <input ref={profileInputRef} type="file" accept="image/*" hidden onChange={guardImageInput(c.handleProfileImageUpload, 'profile')} />
            <div><strong>{named(f.fullName) || f.username}</strong><p>{role === 'client' ? m.roles.client : m.roles.organizer}</p></div>{since && <p>{m.since} {since}</p>}{kyc === 'APPROVED' && <span className="me-ok"><Sign name="check" size={18} />{m.checked}</span>}</div>
            <p role="status" className="ln-fine">{c.isUploadingImage ? m.loading : ''}</p>
            {ask && <section className="me-kyc"><h2><Pen text={ask[0]} brand={false} /></h2><p>{ask[1]}</p>{ask[2] && <button type="button" className="ln-btn ln-btn-navy" onClick={() => c.setShowKycModal(true)}>{ask[2]}</button>}</section>}</aside>
          <form onSubmit={(e) => { e.preventDefault(); if (dirty && !isSaving) void c.handleSaveProfile(); }}>
            {field(m.name, <input value={f.fullName} autoComplete="name" aria-invalid={!!err('fullName')} onChange={(e) => { touch(); c.handleFullNameChange(e.target.value); }} />, undefined, err('fullName'))}
            <div className="kt-two">{field(m.user, <input value={f.username} readOnly aria-readonly="true" />, m.userNote)}{field(m.email, <input type="email" value={f.email} readOnly aria-readonly="true" />, m.emailNote)}</div>
            <div className="fld" ref={phone}><span>{m.phone}</span><InternationalPhoneInput key={`${c.savedPhone.country?.iso2 ?? 'none'}-${c.savedPhone.nsn}`} defaultIso2={c.savedPhone.country?.iso2} initialNsn={c.savedPhone.nsn} dark={dark} ariaLabel={m.phone} onChange={(v) => { if (phone.current?.contains(document.activeElement)) touch(); c.setPhoneValue(v); }} /></div>
            <div className="kt-two">{field(m.country, <select value={f.country} onChange={(e) => set(e.target.value === 'Rwanda' ? { country: 'Rwanda', province: 'Kigali City', district: 'Gasabo', sector: '' } : { country: e.target.value, province: '', district: '', sector: '' })}>{!eastAfricanCountries.some((x: { name: string }) => x.name === f.country) && <option value={f.country}>{t(f.country)}</option>}{eastAfricanCountries.map((x: { name: string }) => <option key={x.name} value={x.name}>{t(x.name)}</option>)}</select>)}
              {field(m.province, home ? <select value={f.province} onChange={(e) => set({ province: e.target.value, district: provinces[e.target.value]?.[0] ?? '', sector: '' })}>{!provinces[f.province] && <option value={f.province}>{f.province}</option>}{Object.keys(provinces).map((x) => <option key={x}>{x}</option>)}</select> : <input value={f.province} onChange={(e) => put('province', e.target.value)} />)}</div>
            <div className="kt-two">{field(m.district, home && provinces[f.province] ? <select value={f.district} onChange={(e) => set({ district: e.target.value, sector: '' })}>{!provinces[f.province].includes(f.district) && <option value={f.district}>{f.district}</option>}{provinces[f.province].map((x) => <option key={x}>{x}</option>)}</select> : <input value={f.district} onChange={(e) => put('district', e.target.value)} />)}{field(m.sector, <input value={f.sector} onChange={(e) => put('sector', e.target.value)} />)}</div>
            {business && <Business c={business} touch={touch} field={field} />}
            <p className="ln-hear" role="status">{done ? w.saved : ''}</p>
            <div className="me-save" data-on={dirty || undefined}><span>{dirty ? w.changed : done ? w.saved : ''}</span>{dirty && <button type="button" className="ln-btn ln-btn-line" disabled={isSaving} onClick={() => { for (const k of Object.keys(before.form) as (keyof typeof f)[]) if (before.form[k] !== f[k]) c.handleInputChange(k, before.form[k]); setBefore(null); }}>{w.undo}</button>}<button type="submit" className="ln-btn ln-btn-pink" disabled={!dirty || isSaving}>{isSaving ? w.saving : w.save}</button></div>
          </form>
        </div>
      </div></main>
      {modals}
    </>
  );
}

function Business({ c, touch, field }: { c: CoordinatorProfileController; touch: () => void; field: (label: string, input: ReactNode, note?: string, bad?: string) => ReactNode }) {
  const m = useYouWords().me, { t } = useLanguage(), f = c.formData, on = (k: 'organizationName' | 'businessType' | 'taxId' | 'businessAddress' | 'website') => ({ value: f[k] ?? '', onChange: (e: { target: { value: string } }) => { touch(); c.handleInputChange(k, e.target.value); } });
  return (
    <><h2 className="kt-h me-work"><Pen text={m.work} brand={false} /></h2>{field(m.org, <input {...on('organizationName')} />)}
      <div className="kt-two">{field(m.kind, <select {...on('businessType')}><option value="" />{f.businessType && !BUSINESS_TYPES.includes(f.businessType) && <option>{f.businessType}</option>}{BUSINESS_TYPES.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select>)}{field(m.tax, <input {...on('taxId')} />)}</div>
      {field(m.address, <input {...on('businessAddress')} />)}{field(m.site, <input inputMode="url" {...on('website')} />)}</>
  );
}
