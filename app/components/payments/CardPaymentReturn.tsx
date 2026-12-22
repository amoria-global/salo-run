'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { pollPaymentStatus } from '@/lib/xentripay';
import { pollDonationStatus } from '@/lib/donationApi';
import { RETURN_PARAM, forgetCardPayment, waitingCardPayment, type CardPayment } from '@/lib/payments/cardPage';

type Step = 'checking' | 'success' | 'failed' | 'unknown';

const TEXT: Record<Step, { title: string; body: string }> = {
  checking: { title: 'Checking your card payment', body: 'This usually takes a few seconds. Please do not pay again while we check.' },
  success: { title: 'Payment received', body: 'Thank you. Your payment is confirmed.' },
  failed: { title: 'The payment did not go through', body: 'The card provider says this payment was not completed. You can close this and try again.' },
  unknown: { title: 'We could not confirm it yet', body: 'Your card may still have been charged, so please do not pay again. We keep checking, and your payments page and your email will show the result.' },
};

/** Mounted once. When someone comes back from the provider's card page, it says what became of the payment. */
export default function CardPaymentReturn() {
  const [payment, setPayment] = useState<CardPayment | null>(null);
  const [step, setStep] = useState<Step>('checking');
  const stop = useRef<(() => void) | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const look = useCallback(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has(RETURN_PARAM)) {
      url.searchParams.delete(RETURN_PARAM);
      window.history.replaceState(window.history.state, '', url.toString());
    }
    const p = waitingCardPayment();
    if (!p) return;
    stop.current?.();
    setPayment(p);
    setStep('checking');
    // A provider reports "failed" while the card form is still open. Right after the start that means "not yet".
    const stillEarly = Math.min(45_000, Math.max(0, 180_000 - (Date.now() - p.startedAt)));
    const done = (next: Step) => () => {
      setStep(next);
      if (next !== 'unknown') forgetCardPayment();
    };
    const poll = p.kind === 'donation' ? pollDonationStatus : pollPaymentStatus;
    stop.current = poll(p.refid, { onSuccess: done('success'), onFailure: done('failed'), onError: done('unknown') }, 3000, 40, stillEarly);
  }, []);

  useEffect(() => {
    look();
    // Coming back with the Back button can show the page as it was, without running anything again.
    const shown = (e: PageTransitionEvent) => { if (e.persisted) look(); };
    window.addEventListener('pageshow', shown);
    return () => { window.removeEventListener('pageshow', shown); stop.current?.(); };
  }, [look]);

  useEffect(() => { if (payment) box.current?.focus(); }, [payment, step]);

  if (!payment) return null;
  const close = () => {
    stop.current?.();
    forgetCardPayment();
    setPayment(null);
    if (step === 'success') window.location.reload(); // the page behind still shows the payment as due
  };
  const accent = step === 'success' ? '#059669' : step === 'failed' ? '#dc2626' : '#083A85';
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100000, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(15,23,42,0.6)' }}>
      <div
        ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="card-return-title" aria-describedby="card-return-body"
        style={{ width: '100%', maxWidth: 420, background: '#fff', color: '#0f172a', borderRadius: 18, padding: 28, textAlign: 'center', outline: 'none', boxShadow: '0 24px 60px rgba(0,0,0,0.3)' }}
      >
        <i
          aria-hidden="true"
          className={`bi ${step === 'success' ? 'bi-check-circle-fill' : step === 'failed' ? 'bi-x-circle-fill' : 'bi-hourglass-split'}`}
          style={{ fontSize: 40, color: accent }}
        />
        <h2 id="card-return-title" style={{ fontSize: 20, fontWeight: 700, margin: '12px 0 8px' }}>{TEXT[step].title}</h2>
        <p id="card-return-body" aria-live="polite" style={{ fontSize: 15, lineHeight: 1.6, color: '#475569', margin: 0 }}>{TEXT[step].body}</p>
        <div style={{ display: 'grid', gap: 10, marginTop: 22 }}>
          {step === 'checking' && (
            <a href={payment.paymentUrl} style={{ color: '#083A85', fontWeight: 600, padding: '10px 0' }}>I have not paid yet. Open the card page</a>
          )}
          <button
            type="button" onClick={close}
            style={{ minHeight: 44, borderRadius: 10, border: step === 'checking' ? '1px solid #cbd5e1' : 'none', background: step === 'checking' ? '#fff' : '#083A85', color: step === 'checking' ? '#0f172a' : '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer' }}
          >
            {step === 'checking' ? 'Close' : step === 'success' ? 'Continue' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
