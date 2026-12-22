'use client';

import MoneyInput from '../components/MoneyInput';
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from '../components/sidebar';
import Topbar from '../components/topbar';
import { useTheme } from '../context/ThemeContext';
import { useDashboardAuth } from '../providers/AuthProvider';
import {
  getDonationTiers,
  getCurrencyRates,
  getCurrencies,
  createPublicDonation,
  initiateDonationPayment,
  pollDonationStatus,
  type ExchangeRate,
  type CurrencyInfo,
} from '@/lib/donationApi';
import { PaymentMethodPicker, type PaymentMethodSelection } from '../components/payments/PaymentMethodPicker';
import { usePaymentCountry } from '@/lib/payments/usePaymentCountry';
import InternationalPhoneInput, { type PhoneValue } from '../components/phone/InternationalPhoneInput';
import { useLanguage } from '../context/LanguageContext';
import { useUiGlass } from '@/app/lib/useUiGlass';
import { cardReturnUrl, goToCardPage } from '@/lib/payments/cardPage';

const FALLBACK_TIERS = [1000, 2000, 5000, 10000];

const CATEGORIES = [
  { icon: 'bi-people-fill', title: 'Family Support', description: 'Help families access healthcare, housing, and essential needs.' },
  { icon: 'bi-book-fill', title: 'Education', description: 'Provide books, supplies, and resources to children in need.' },
  { icon: 'bi-basket3-fill', title: 'Food Programs', description: 'Ensure nutritious meals reach those facing food insecurity.' },
  { icon: 'bi-heart-pulse-fill', title: 'Disability Support', description: 'Provide assistive devices and care for individuals with disabilities.' },
];

type Step = 'form' | 'payment' | 'polling' | 'success' | 'failed' | 'unconfirmed';

type DonateRole = 'photographer' | 'client' | 'event-coordinator';

interface DonatePageProps {
  userRole?: DonateRole;
}

export default function DonatePage({ userRole = 'client' }: DonatePageProps) {
  const { colors, actualTheme } = useTheme();
  const { user } = useDashboardAuth();
  const { t: tl } = useLanguage();
  const glass = useUiGlass();

  const categories = [
    { icon: 'bi-people-fill', title: tl('Family Support'), description: tl('Help families access healthcare, housing, and essential needs.') },
    { icon: 'bi-book-fill', title: tl('Education'), description: tl('Provide books, supplies, and resources to children in need.') },
    { icon: 'bi-basket3-fill', title: tl('Food Programs'), description: tl('Ensure nutritious meals reach those facing food insecurity.') },
    { icon: 'bi-heart-pulse-fill', title: tl('Disability Support'), description: tl('Provide assistive devices and care for individuals with disabilities.') },
  ];

  // Data
  const [tiers, setTiers] = useState<number[]>(FALLBACK_TIERS);
  const [exchangeRates, setExchangeRates] = useState<Record<string, ExchangeRate>>({});
  const [baseCurrency, setBaseCurrency] = useState('RWF');
  const [currencies, setCurrencies] = useState<CurrencyInfo[]>([]);

  // Form
  const [activeCategory, setActiveCategory] = useState(0);
  const [selectedTier, setSelectedTier] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState('');
  const [isCustom, setIsCustom] = useState(false);
  const [currency, setCurrency] = useState('RWF');
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Payment
  const [step, setStep] = useState<Step>('form');
  const [paymentMethod, setPaymentMethod] = useState('');
  // Selected operator's canonical provider id (e.g. "MTN", "MPESA") + method type,
  // both come from PaymentMethodPicker so donations work in every PawaPay country.
  const [operatorProvider, setOperatorProvider] = useState('');
  const [methodType, setMethodType] = useState<'MOBILE_MONEY' | 'CARD'>('MOBILE_MONEY');
  const { country: payCountry, setCountry: setPayCountry } = usePaymentCountry();
  const [phone, setPhone] = useState<PhoneValue | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [donationId, setDonationId] = useState('');
  const [paymentUrl, setPaymentUrl] = useState('');
  const stopPollingRef = useRef<(() => void) | null>(null);

  // Pre-fill from user profile
  useEffect(() => {
    if (user) {
      setDonorName(`${user.firstName || ''} ${user.lastName || ''}`.trim());
      setDonorEmail(user.email || '');
    }
  }, [user]);

  // Fetch tiers
  useEffect(() => {
    getDonationTiers().then(res => {
      if (res.success && res.data) {
        if (res.data.tiers?.length) setTiers(res.data.tiers.map(t => t.amount));
        if (res.data.baseCurrency) setBaseCurrency(res.data.baseCurrency);
      }
    });
  }, []);

  // Fetch rates
  useEffect(() => {
    getCurrencyRates().then(res => {
      if (res.success && res.data) setExchangeRates(res.data);
    });
  }, []);

  // Fetch currencies
  useEffect(() => {
    getCurrencies().then(res => {
      if (res.success && res.data) setCurrencies(res.data);
    });
  }, []);

  // Conversion helpers
  const getRate = useCallback((code: string): number => {
    const base = exchangeRates[baseCurrency];
    const target = exchangeRates[code];
    if (base?.rateToUsd && target?.rateToUsd) return target.rateToUsd / base.rateToUsd;
    return 1;
  }, [exchangeRates, baseCurrency]);

  const convert = useCallback((rwf: number): number => {
    const rate = getRate(currency);
    return rate === 1 ? Math.round(rwf) : Math.round(rwf * rate * 100) / 100;
  }, [currency, getRate]);

  const formatAmt = (val: number): string => {
    const frac = getRate(currency) === 1 ? 0 : 2;
    return `${new Intl.NumberFormat('en-US', { minimumFractionDigits: 0, maximumFractionDigits: frac }).format(val)} ${currency}`;
  };

  const getAmount = (): number => {
    if (isCustom && customAmount) return parseFloat(customAmount) || 0;
    if (selectedTier !== null) return convert(selectedTier);
    return 0;
  };

  const canSubmit = getAmount() > 0 && (!isAnonymous ? donorName.trim() && donorEmail.trim() : true);

  // Currency list
  const currencyList = Object.keys(exchangeRates).length > 0
    ? Object.keys(exchangeRates)
    : currencies.map(c => c.code).filter(Boolean);
  if (!currencyList.includes(baseCurrency)) currencyList.unshift(baseCurrency);

  // Handle donation submission
  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      const matchedCurrency = currencies.find(c => c.code === currency);
      const res = await createPublicDonation({
        amount: getAmount().toString(),
        currencyId: matchedCurrency?.id,
        donorName: isAnonymous ? undefined : donorName || undefined,
        donorEmail: isAnonymous ? undefined : donorEmail || undefined,
        message: message || `${categories[activeCategory].title} donation`,
      });
      if (!res.success || !res.data) throw new Error(res.error || tl('Failed to create donation'));
      setDonationId(res.data.id);
      setStep('payment');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  // Handle payment initiation
  const handlePay = async () => {
    if (!paymentMethod) { setError(tl('Please select a payment method')); return; }
    if (methodType !== 'CARD' && !phone?.isValid) {
      setError(tl('Please enter a valid phone number for the selected country')); return;
    }
    setLoading(true);
    setError('');
    try {
      const telecom = methodType === 'CARD' ? '' : operatorProvider;
      const method = methodType;
      const res = await initiateDonationPayment({
        donationId,
        phone: phone?.digits || undefined,
        telecomProvider: telecom || undefined,
        paymentMethod: method,
        redirectUrl: methodType === 'CARD' ? cardReturnUrl() : undefined,
        country: payCountry || undefined,
      });
      // A start we cannot confirm is not a failure: the prompt may already be on the phone, so no Pay button comes back.
      if (res.ambiguous) { setStep('unconfirmed'); return; }
      if (!res.success || !res.data) throw new Error(res.error || tl('Failed to initiate payment'));
      if (res.data.paymentUrl && paymentMethod === 'card'
        && goToCardPage({ refid: res.data.refid, paymentUrl: res.data.paymentUrl, kind: 'donation' })) return;
      if (res.data.paymentUrl) setPaymentUrl(res.data.paymentUrl);
      setStep('polling');
      // Start polling
      stopPollingRef.current = pollDonationStatus(res.data.refid, {
        onSuccess: () => setStep('success'),
        onFailure: () => setStep('failed'),
        // Running out of time is not a failure: the payment may still have gone through (docs/PAYMENTS.md rule 2).
        onError: () => setStep('unconfirmed'),
      }, 5000, 60, method === 'CARD' ? 180_000 : 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => { if (stopPollingRef.current) stopPollingRef.current(); };
  }, []);

  const resetAll = () => {
    setStep('form');
    setSelectedTier(null);
    setCustomAmount('');
    setIsCustom(false);
    setMessage('');
    setPaymentMethod('');
    setOperatorProvider('');
    setMethodType('MOBILE_MONEY');
    setPhone(null);
    setError('');
    setDonationId('');
    setPaymentUrl('');
    if (stopPollingRef.current) stopPollingRef.current();
  };

  // UI-only restyle under Compact Glass: the AA accent for text and borders, the primary gradient for filled
  // buttons, the glass tint for selected tiles. The classic page keeps its exact values. No payment logic changes.
  const accent = glass ? 'var(--g-accent-text)' : '#F20C8F';
  const accentFill = glass ? 'var(--g-primary-dark)' : accent;
  const accentSoft = glass ? 'var(--g-tint)' : (actualTheme === 'dark' ? `${accent}15` : `${accent}08`);

  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: colors.bgPrimary, overflow: 'hidden', width: '100%' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Topbar userRole={userRole} />
        <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', backgroundColor: colors.bgPrimary }}>
    <div className="g-donate" style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: '720px', margin: '0 auto' }}>
      {/* Header */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 20,
          padding: 'clamp(22px, 3vw, 32px)',
          marginBottom: 24,
          background: glass ? 'var(--g-grad-wallet)' : 'linear-gradient(135deg, #083A85 0%, #0D52BD 55%, #F20C8F 130%)',
          color: '#fff',
          boxShadow: '0 18px 44px rgba(8, 58, 133, 0.28)',
        }}
      >
        <div
          aria-hidden
          style={{
            position: 'absolute',
            right: -60,
            top: -40,
            width: 220,
            height: 220,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(242,12,143,0.45) 0%, rgba(242,12,143,0) 65%)',
            filter: 'blur(2px)',
          }}
        />
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              background: 'rgba(255,255,255,0.16)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <i className="bi bi-heart-fill" style={{ fontSize: 22, color: '#fff' }} />
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.24)',
                backdropFilter: 'blur(6px)',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: '#fff',
                marginBottom: 8,
              }}
            >
              {tl('GIVE BACK')}
            </div>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.6rem, 2.5vw, 2rem)', fontWeight: 800, letterSpacing: '-0.02em', color: '#fff' }}>
              {tl('Support a cause')}
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: '0.95rem', color: 'rgba(255,255,255,0.88)', maxWidth: 520, lineHeight: 1.5 }}>
              {tl('Your donation helps support vulnerable families, educate children, and empower those in need.')}
            </p>
          </div>
        </div>
      </div>

      {/* ═══════ FORM STEP ═══════ */}
      {step === 'form' && (
        <div style={{
          background: colors.bgSecondary, borderRadius: '16px', padding: 'clamp(20px, 3vw, 28px)',
          border: `1px solid ${colors.borderPrimary}`, boxShadow: colors.shadowCard,
        }}>
          {/* Categories */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, color: colors.textSecondary, display: 'block', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {tl('Donation Category')}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {categories.map((cat, i) => (
                <button key={i} data-ck-shape="card" onClick={() => setActiveCategory(i)} style={{
                  padding: '14px 12px', borderRadius: '12px', border: `2px solid ${activeCategory === i ? accent : colors.borderPrimary}`,
                  background: activeCategory === i ? accentSoft : colors.bgCard,
                  cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s',
                }}>
                  <i className={`bi ${cat.icon}`} style={{ fontSize: '18px', color: activeCategory === i ? accent : colors.textSecondary, display: 'block', marginBottom: '6px' }} />
                  <div style={{ fontSize: '13px', fontWeight: 600, color: activeCategory === i ? accent : colors.textPrimary }}>{cat.title}</div>
                  <div style={{ fontSize: '11px', color: colors.textSecondary, lineHeight: 1.4, marginTop: '2px' }}>{cat.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Amount Tiers */}
          <div style={{ marginBottom: '12px' }}>
            <label style={{ fontSize: '13px', fontWeight: 600, color: colors.textSecondary, display: 'block', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {tl('Amount')}
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              {tiers.map(tier => {
                const converted = convert(tier);
                const active = !isCustom && selectedTier === tier;
                return (
                  <button key={tier} onClick={() => { setSelectedTier(tier); setIsCustom(false); setCustomAmount(''); }} style={{
                    padding: '12px 10px', borderRadius: '10px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                    border: `2px solid ${active ? accent : colors.borderPrimary}`,
                    background: active ? accentSoft : colors.bgCard,
                    color: active ? accent : colors.textPrimary,
                  }}>
                    {formatAmt(converted)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom amount: one field, the currency inside it. The suggested tiers above follow the currency. */}
          <div style={{ marginBottom: '20px' }}>
            <MoneyInput
              label={tl('Custom amount')}
              value={customAmount}
              onChange={(v) => { setCustomAmount(v); setIsCustom(true); setSelectedTier(null); }}
              onFocus={() => { setIsCustom(true); setSelectedTier(null); }}
              currencyId={currency}
              onCurrencyChange={(code) => { setCurrency(code); setCustomAmount(''); }}
              currencies={currencyList.map((code) => ({ value: code, code, name: currencies.find((c) => c.code === code)?.name || code }))}
              placeholder={tl('Custom amount')}
              showLimits={false}
              showQuickPick={false}
              keepAmountOnCurrencyChange={false}
            />
          </div>

          {/* Divider */}
          <div style={{ height: '1px', background: colors.borderPrimary, margin: '20px 0' }} />

          {/* Donor info */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <label style={{ fontSize: '13px', fontWeight: 600, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {tl('Your Information')}
              </label>
              <button className="gk-target" aria-pressed={isAnonymous} onClick={() => setIsAnonymous(!isAnonymous)} style={{
                padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', marginLeft: 'auto',
                border: `1px solid ${isAnonymous ? accent : colors.borderPrimary}`,
                background: isAnonymous ? accentFill : 'transparent', color: isAnonymous ? '#fff' : colors.textSecondary,
              }}>
                {isAnonymous ? tl('Anonymous') : tl('Make Anonymous')}
              </button>
            </div>
            {!isAnonymous && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <input type="text" placeholder={tl('Full Name')} value={donorName} onChange={e => setDonorName(e.target.value)}
                  style={{ padding: '10px 14px', borderRadius: '10px', border: `1px solid ${colors.borderPrimary}`, fontSize: '15px', color: colors.textPrimary, background: colors.bgInput, outline: 'none' }}
                />
                <input type="email" placeholder={tl('Email')} value={donorEmail} onChange={e => setDonorEmail(e.target.value)}
                  style={{ padding: '10px 14px', borderRadius: '10px', border: `1px solid ${colors.borderPrimary}`, fontSize: '15px', color: colors.textPrimary, background: colors.bgInput, outline: 'none' }}
                />
              </div>
            )}
          </div>

          {/* Message */}
          <div style={{ marginBottom: '20px' }}>
            <textarea placeholder={tl('Add a message (optional)')} value={message} onChange={e => setMessage(e.target.value)} rows={2}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: `1px solid ${colors.borderPrimary}`, fontSize: '15px', color: colors.textPrimary, background: colors.bgInput, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }}
            />
          </div>

          {/* Total */}
          {getAmount() > 0 && (
            <div style={{
              background: glass ? 'var(--g-success-bg)' : (actualTheme === 'dark' ? 'rgba(16, 185, 129, 0.1)' : '#f0fdf4'),
              border: glass ? '1px solid var(--g-success)' : '1px solid #bbf7d0', borderRadius: '10px', padding: '10px 14px', marginBottom: '16px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: 700, color: colors.textPrimary }}>
                <span>{tl('Total Donation:')}</span>
                <span style={{ color: accent }}>{formatAmt(getAmount())}</span>
              </div>
            </div>
          )}

          {error && <p style={{ color: colors.statusError, fontSize: '13px', textAlign: 'center', marginBottom: '12px' }}>{tl(error)}</p>}

          <button onClick={handleSubmit} disabled={!canSubmit || loading} style={{
            width: '100%', padding: '14px', borderRadius: '12px', border: 'none', fontSize: '15px', fontWeight: 600, cursor: canSubmit && !loading ? 'pointer' : 'not-allowed', transition: 'all 0.2s',
            background: canSubmit ? accentFill : colors.bgTertiary, color: canSubmit ? '#fff' : colors.textTertiary,
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
          }}>
            {loading ? <><i className="bi bi-arrow-repeat" style={{ animation: 'spin 1s linear infinite' }} /> {tl('Processing...')}</> : <><i className="bi bi-heart-fill" /> {tl('Proceed to Payment')}</>}
          </button>
        </div>
      )}

      {/* ═══════ PAYMENT STEP ═══════ */}
      {step === 'payment' && (
        <div style={{
          background: colors.bgSecondary, borderRadius: '16px', padding: 'clamp(20px, 3vw, 28px)',
          border: `1px solid ${colors.borderPrimary}`, boxShadow: colors.shadowCard,
        }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: colors.textPrimary, marginBottom: '6px' }}>{tl('Choose Payment Method')}</h3>
          <p style={{ fontSize: '13px', color: colors.textSecondary, marginBottom: '16px' }}>{tl('Donation:')} <strong style={{ color: accent }}>{formatAmt(getAmount())}</strong></p>

          <div style={{ marginBottom: '16px' }}>
            <PaymentMethodPicker
              country={payCountry}
              onCountryChange={(iso2) => { setPayCountry(iso2); setPaymentMethod(''); setOperatorProvider(''); }}
              selectedMethodId={paymentMethod || null}
              onSelect={(sel: PaymentMethodSelection) => {
                setPaymentMethod(sel.methodId);
                setOperatorProvider(sel.operator?.id ?? '');
                setMethodType(sel.type);
              }}
              allowCard
              disabled={loading}
            />
          </div>

          {paymentMethod && methodType !== 'CARD' && (
            <div style={{ marginBottom: '16px' }}>
              <label style={{ fontSize: '12px', fontWeight: 600, color: colors.textSecondary, display: 'block', marginBottom: '6px', textTransform: 'uppercase' }}>{tl('Phone Number')}</label>
              <InternationalPhoneInput
                defaultIso2={payCountry}
                dark={actualTheme === 'dark'}
                ariaLabel={tl('Mobile money phone number')}
                onChange={(value) => setPhone(value)}
              />
            </div>
          )}

          {error && <p style={{ color: colors.statusError, fontSize: '13px', textAlign: 'center', marginBottom: '12px' }}>{error}</p>}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => { setStep('form'); setError(''); }} style={{
              flex: 1, padding: '12px', borderRadius: '12px', border: `2px solid ${colors.borderPrimary}`, background: 'transparent',
              color: colors.textSecondary, fontSize: '14px', fontWeight: 600, cursor: 'pointer',
            }}>
              {tl('Back')}
            </button>
            <button onClick={handlePay} disabled={loading || !paymentMethod} style={{
              flex: 2, padding: '12px', borderRadius: '12px', border: 'none', fontSize: '14px', fontWeight: 600,
              background: paymentMethod ? accentFill : colors.bgTertiary, color: paymentMethod ? '#fff' : colors.textTertiary,
              cursor: paymentMethod && !loading ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
            }}>
              {loading ? <><i className="bi bi-arrow-repeat" style={{ animation: 'spin 1s linear infinite' }} /> {tl('Processing...')}</> : tl('Pay Now')}
            </button>
          </div>
        </div>
      )}

      {/* ═══════ POLLING STEP ═══════ */}
      {step === 'polling' && (
        <div style={{
          background: colors.bgSecondary, borderRadius: '16px', padding: '40px 28px', textAlign: 'center',
          border: `1px solid ${colors.borderPrimary}`, boxShadow: colors.shadowCard,
        }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: `3px solid ${accent}`, borderTopColor: 'transparent', margin: '0 auto 16px', animation: 'spin 1s linear infinite' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: colors.textPrimary, marginBottom: '8px' }}>{tl('Processing Payment')}</h3>
          <p style={{ fontSize: '13px', color: colors.textSecondary, lineHeight: 1.5 }}>
            {paymentMethod === 'card'
              ? tl('Complete the payment on the card page. This page will update automatically.')
              : tl('Please check your phone and approve the payment prompt. This page will update automatically.')}
          </p>
          {paymentUrl && paymentMethod === 'card' && (
            <a href={paymentUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: '12px', color: accent, fontSize: '13px', fontWeight: 600 }}>
              {tl('Open payment page again')}
            </a>
          )}
        </div>
      )}

      {/* ═══════ SUCCESS STEP ═══════ */}
      {step === 'success' && (
        <div style={{
          background: colors.bgSecondary, borderRadius: '16px', padding: '40px 28px', textAlign: 'center',
          border: `1px solid ${colors.borderPrimary}`, boxShadow: colors.shadowCard,
        }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: glass ? 'var(--g-success-bg)' : '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <i className="bi bi-check-lg" style={{ fontSize: '28px', color: 'var(--g-success, #059669)' }} />
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: colors.textPrimary, marginBottom: '8px' }}>{tl('Thank You!')}</h3>
          <p style={{ fontSize: '14px', color: colors.textSecondary, lineHeight: 1.5, marginBottom: '20px' }}>
            {tl("Your donation has been received. You are making a real difference in someone's life.")}
          </p>
          <button onClick={resetAll} style={{
            padding: '12px 28px', borderRadius: '12px', border: 'none', background: accentFill, color: '#fff',
            fontSize: '14px', fontWeight: 600, cursor: 'pointer',
          }}>
            {tl('Make Another Donation')}
          </button>
        </div>
      )}

      {/* ═══════ FAILED STEP ═══════ */}
      {step === 'failed' && (
        <div style={{
          background: colors.bgSecondary, borderRadius: '16px', padding: '40px 28px', textAlign: 'center',
          border: `1px solid ${colors.borderPrimary}`, boxShadow: colors.shadowCard,
        }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: glass ? 'var(--g-error-bg)' : '#fef2f2', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <i className="bi bi-x-lg" style={{ fontSize: '24px', color: 'var(--g-error, #dc2626)' }} />
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: colors.textPrimary, marginBottom: '8px' }}>{tl('Payment Failed')}</h3>
          <p style={{ fontSize: '14px', color: colors.textSecondary, lineHeight: 1.5, marginBottom: '20px' }}>
            {error ? tl(error) : tl('The payment could not be completed. Please try again.')}
          </p>
          <button onClick={resetAll} style={{
            padding: '12px 28px', borderRadius: '12px', border: 'none', background: accentFill, color: '#fff',
            fontSize: '14px', fontWeight: 600, cursor: 'pointer',
          }}>
            {tl('Try Again')}
          </button>
        </div>
      )}

      {/* ═══════ NOT CONFIRMED STEP: the charge may have landed, so there is no Try Again ═══════ */}
      {step === 'unconfirmed' && (
        <div style={{
          background: colors.bgSecondary, borderRadius: '16px', padding: '40px 28px', textAlign: 'center',
          border: `1px solid ${colors.borderPrimary}`, boxShadow: colors.shadowCard,
        }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <i className="bi bi-hourglass-split" style={{ fontSize: '24px', color: '#B45309' }} />
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: 700, color: colors.textPrimary, marginBottom: '8px' }}>{tl("We couldn't confirm this payment yet")}</h3>
          <p style={{ fontSize: '14px', color: colors.textSecondary, lineHeight: 1.5, marginBottom: '8px' }}>
            {tl("If you approved it, the money may already have left your account, so please don't pay again yet.")}
          </p>
          <p style={{ fontSize: '13px', color: colors.textSecondary, lineHeight: 1.6, marginBottom: '20px' }}>
            {tl('Check your phone for the payment message. If nothing arrives in a few minutes, you can safely start again.')}
          </p>
          <button onClick={resetAll} style={{
            padding: '12px 28px', borderRadius: '12px', border: 'none', background: accentFill, color: '#fff',
            fontSize: '14px', fontWeight: 600, cursor: 'pointer',
          }}>
            {tl('Done')}
          </button>
        </div>
      )}

      {/* Spin animation */}
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
        </div>
      </div>
    </div>
  );
}
