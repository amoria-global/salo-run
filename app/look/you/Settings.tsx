'use client';
/** Preferences. What is saved, the checks of a money account and the gates of a withdrawal are those of usePreferences. */
import { Suspense, useId, useState, type ReactNode } from 'react';
import { TabParamHandler, type PreferencesController } from '@/app/components/preferences/usePreferences';
import DeleteAccountSection from '@/app/components/preferences/DeleteAccountSection';
import AddReferralCode from '@/app/components/referral/AddReferralCode';
import InternationalPhoneInput from '@/app/components/phone/InternationalPhoneInput';
import TwoFactorMethods from '@/app/components/TwoFactorMethods';
import { useLanguage } from '@/app/context/LanguageContext';
import Dialog from '../Dialog';
import { Choice, Dots, Sure, Top } from '../kit';
import { Title } from '../money/parts';
import { Pen } from '../parts';
import type { Role } from '../rooms';
import { useThemeNow } from '../theme';
import { useYouWords } from './words';
import './you.css';

type C = PreferencesController;
const FLAG: Record<string, string> = { en: 'gb', fr: 'fr', es: 'es' };
const kindOf = (name: string, type: string) => (type === 'bank' ? 'bank' : /airtel/i.test(name) ? 'airtel' : 'mtn');

export default function Settings({ ctl: c, role }: { ctl: C; role: Role }) {
  const w = useYouWords(), s = w.set, { t } = useLanguage(), dark = useThemeNow() === 'dark', id = useId(), tab = c.activeTab as string, sel = c.selectedPayment, tabs = ['appearance', 'payments', 'notifications', 'security', ...(role === 'photographer' ? ['referral'] : [])];
  const [failed, setFailed] = useState(false), flip = async (k: string, on: boolean, set: (v: boolean) => void) => { setFailed(false); set(!on); if (!(await c.savePreference(k, String(!on)))) { set(on); setFailed(true); } };
  const row = (k: string, on: boolean, save: string, set: (v: boolean) => void) => <label key={k} className="sw"><span><b>{s.rows[k][0]}</b><small>{s.rows[k][1]}</small></span><input type="checkbox" role="switch" checked={on} onChange={() => void flip(save, on, set)} /></label>;
  const old = (x: ReactNode) => <div className="tm" data-translate="">{x}</div>;
  return (
    <main className="ln kt" data-no-translate=""><div className="ln-in">
      <Suspense fallback={null}><TabParamHandler setActiveTab={c.setActiveTab} setShowAddPaymentModal={c.setShowAddPaymentModal} /></Suspense>
      <Top title={s.title} /><div className="kt-tools"><Choice value={tab} onChange={(k) => c.setActiveTab(k as typeof c.activeTab)} label={s.which} options={tabs.map((k) => [k, s.tabs[k]])} /></div>
      <div className="set">
        {tab === 'appearance' && <><section><Title id="se-l" text={s.look} /><p>{s.lookLine}</p><fieldset className="wd-pick set-look"><legend className="ln-hear">{s.look.replace(/[{}]/g, '')}</legend>{c.themeOptions.map((o) => <label key={o.mode}><input type="radio" name={`${id}m`} checked={c.theme === o.mode} onChange={() => { c.setTheme(o.mode); void c.savePreference('theme', o.mode); }} /><i data-mode={o.mode} aria-hidden="true" /><span><b>{s.modes[o.mode]?.[0] ?? t(o.label)}</b><small>{s.modes[o.mode]?.[1]}</small></span></label>)}</fieldset></section>
          <section><Title id="se-t" text={s.tongue} /><fieldset className="wd-pick"><legend className="ln-hear">{s.tongue.replace(/[{}]/g, '')}</legend>{c.languages.map((l) => <label key={l.code} lang={l.code}><input type="radio" name={`${id}l`} checked={c.language === l.code} onChange={() => { c.setLanguage(l.code); void c.savePreference('language', l.code); }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/flags/${FLAG[l.code] ?? l.flag}.svg`} alt="" width={36} height={25} /><span><b>{l.nativeLabel}</b></span></label>)}</fieldset></section></>}
        {tab === 'payments' && <section>{!c.paymentMethods.length ? <div className="kt-none"><h2><Pen text={s.noOne} brand={false} /></h2><p>{s.noOneLine}</p><div className="ln-acts"><button type="button" className="ln-btn ln-btn-pink" onClick={() => c.setShowAddPaymentModal(true)}>{s.addOne}</button></div></div> : (
          <><Title id="se-m" text={s.money}><button type="button" className="ln-btn ln-btn-pink" onClick={() => c.setShowAddPaymentModal(true)}>{s.addOne}</button></Title><p>{s.moneyLine}</p>
            <ul className="accts">{c.paymentMethods.map((m) => { const k = kindOf(m.name, m.type), n = t(m.name); return (
              <li key={m.id} data-kind={k}><header><b>{n}</b>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {k !== 'bank' && <img src={k === 'mtn' ? '/pay/momo.webp' : '/pay/airtel.svg'} alt="" width={44} height={44} />}</header><strong>{m.details}</strong><footer><span>{m.accountName}</span>{m.isDefault && <em>{s.first}</em>}</footer><Dots label={s.moreFor(n)} deeds={[!m.isDefault && { word: s.makeFirst, go: () => void c.handleSetDefault(m.id) }, { word: s.change, go: () => { c.setSelectedPayment(m); c.setShowEditPaymentModal(true); } }, { word: s.gone, bad: true, go: () => { c.setSelectedPayment(m); c.setShowDeleteModal(true); } }]} /></li>); })}</ul></>
        )}</section>}
        {tab === 'notifications' && <section><Title id="se-n" text={s.tell} /><p>{s.tellLine}</p>{failed && <p className="wrong" role="alert">{s.failed}</p>}<h3>{s.how}</h3>{row('email', c.emailNotifications, 'email_notifications', c.setEmailNotifications)}{row('push', c.pushNotifications, 'push_notifications', c.setPushNotifications)}<h3>{s.what}</h3>
          {role === 'photographer' ? <>{row('payments', c.paymentNotifications, 'payment_notifications', c.setPaymentNotifications)}{row('tips', c.tipsAndBonuses, 'tips_and_bonuses', c.setTipsAndBonuses)}</> : <>{row('albums', c.albumNotifications, 'album_notifications', c.setAlbumNotifications)}{row('bookings', c.bookingNotifications, 'booking_notifications', c.setBookingNotifications)}</>}
          {role === 'client' && row('gifts', c.giftNotifications, 'gift_notifications', c.setGiftNotifications)}{role === 'event-coordinator' && row('streams', c.streamFeeNotifications, 'stream_fee_notifications', c.setStreamFeeNotifications)}{row('safety', c.securityAlerts, 'security_alerts', c.setSecurityAlerts)}</section>}
        {tab === 'security' && <><section><Title id="se-2" text={s.two}>{c.totpEnabled && <span className="kt-state" data-tone="good">{s.on}</span>}</Title><p>{s.twoLine}</p>{old(<TwoFactorMethods theme={{ colors: c.colors, dark }} onStatus={(st) => { c.setTotpEnabled(st.enabled); if (st.enabled !== !!c.user?.twoFactorEnabled) c.updateUser({ twoFactorEnabled: st.enabled }); }} />)}</section>
          <section><Title id="se-c" text={s.code} /><p>{s.codeLine(c.user?.email || w.me.email)}</p></section><section><Title id="se-d" text={s.leave} /><p>{s.leaveLine}</p>{old(<DeleteAccountSection role={role} />)}</section></>}
        {tab === 'referral' && role === 'photographer' && <section><Title id="se-r" text={s.who} /><p>{s.whoLine}</p>{old(<AddReferralCode initialCode={typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('ref') || '' : ''} autoOpen />)}</section>}
      </div>
      {c.accountError && tab === 'payments' && <p className="wrong" role="alert">{t(c.accountError)}</p>}
      {c.showAddPaymentModal && <Add c={c} dark={dark} />}
      {c.showDeleteModal && sel && <Sure bad title={s.goneTitle(t(sel.name))} line={s.goneLine} yes={s.gone} onNo={() => { c.setShowDeleteModal(false); c.setSelectedPayment(null); }} onYes={() => void c.handleDeletePayment()} />}
      {c.showEditPaymentModal && sel && <Dialog labelledBy="se-ch" onClose={() => { c.setShowEditPaymentModal(false); c.setSelectedPayment(null); }} closeLabel={w.close}><h2 id="se-ch">{s.changeTitle}</h2><p>{s.changeLine}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-navy" onClick={() => { c.setShowEditPaymentModal(false); c.setSelectedPayment(null); }}>{w.ok}</button></div></Dialog>}
    </div></main>
  );
}

function Add({ c, dark }: { c: C; dark: boolean }) {
  const w = useYouWords(), s = w.set, { t } = useLanguage(), id = useId(), busy = c.isSavingPreference, bank = c.paymentType === 'bank';
  return (
    <Dialog labelledBy={id} wide busy={busy} onClose={() => { c.setShowAddPaymentModal(false); c.resetForm(); }} closeLabel={w.close}><h2 id={id}><Pen text={s.addTitle} brand={false} /></h2><p>{s.moneyLine}</p>
      <form className="kt-form" onSubmit={(e) => { e.preventDefault(); if (!busy) void c.handleAddPayment(); }}>
        <fieldset className="wd-pick set-kind"><legend>{s.kind}</legend>{([['mtn', s.momo, '/pay/momo.webp'], ['airtel', s.airtel, '/pay/airtel.svg'], ['bank', s.bank, '']] as const).map(([k, n, img]) => <label key={k}><input type="radio" name={`${id}k`} checked={c.paymentType === k} onChange={() => c.setPaymentType(k)} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {img ? <img src={img} alt="" width={38} height={38} /> : <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" /></svg>}<span><b>{n}</b></span></label>)}</fieldset>
        {bank ? <><label className="fld">{s.bankPick}<select value={c.selectedBank} onChange={(e) => c.setSelectedBank(e.target.value)}><option value="" />{c.bankProviders.map((b) => <option key={b.id} value={b.name}>{b.name}</option>)}</select></label><label className="fld">{s.number}<input inputMode="numeric" autoComplete="off" value={c.bankAccountNumber} onChange={(e) => c.setBankAccountNumber(e.target.value)} /></label><label className="fld">{s.holder}<input autoComplete="name" value={c.bankAccountName} onChange={(e) => c.setBankAccountName(e.target.value)} /><small>{s.holderNote}</small></label></>
          : <><div className="fld"><span>{s.phoneN}</span><InternationalPhoneInput key={c.phoneFieldKey} defaultIso2={c.defaultPhoneIso2} dark={dark} ariaLabel={s.phoneN} onChange={(v) => { c.setMobilePhone(v); c.setValidationError(''); }} /></div><label className="fld">{s.holder}<input autoComplete="name" value={c.accountHolderName} onChange={(e) => c.setAccountHolderName(e.target.value)} /><small>{s.holderNote}</small></label></>}
        {c.validationError && <p className="wrong" role="alert">{t(c.validationError)}</p>}
        <div className="dg-acts"><button type="submit" className="ln-btn ln-btn-pink" disabled={busy}>{busy ? w.saving : s.addGo}</button></div>
      </form></Dialog>
  );
}
