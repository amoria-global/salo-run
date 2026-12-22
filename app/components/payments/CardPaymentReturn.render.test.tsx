import { execSync } from 'node:child_process';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Callbacks = { onSuccess: () => void; onFailure: () => void; onError: () => void };
const poll = vi.hoisted(() => vi.fn());
vi.mock('@/lib/xentripay', () => ({ pollPaymentStatus: poll }));
vi.mock('@/lib/donationApi', () => ({ pollDonationStatus: poll }));
import CardPaymentReturn from './CardPaymentReturn';
import { cardReturnUrl, goToCardPage, waitingCardPayment } from '@/lib/payments/cardPage';

let root: Root, host: HTMLElement, cb: Callbacks;
const show = () => act(async () => { root.render(<CardPaymentReturn />); });
const start = (leave = vi.fn()) => goToCardPage({ refid: 'R1', paymentUrl: 'https://pay.example/R1', kind: 'booking' }, leave);

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  sessionStorage.clear();
  window.history.replaceState(null, '', '/user/client/payments?tab=due');
  poll.mockReset().mockImplementation((_r: string, c: Callbacks) => { cb = c; return vi.fn(); });
  host = document.body.appendChild(document.createElement('div'));
  root = createRoot(host);
});
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('leaving for the card page', () => {
  it('uses this same tab, remembers the payment, and only follows a secure address', () => {
    const leave = vi.fn();
    expect(start(leave)).toBe(true);
    expect(leave).toHaveBeenCalledWith('https://pay.example/R1');
    expect(waitingCardPayment()?.refid).toBe('R1');
    expect(goToCardPage({ refid: 'R2', paymentUrl: 'javascript:alert(1)', kind: 'booking' }, leave)).toBe(false);
    expect(leave).toHaveBeenCalledTimes(1);
  });
  it('comes back to the page it left, with its own address kept', () => {
    expect(cardReturnUrl('https://dashboard.connekyt.com/user/client/payments?tab=due')).toBe('https://dashboard.connekyt.com/user/client/payments?tab=due&cardReturn=1');
    expect(cardReturnUrl('http://localhost:3000/user/client/payments')).toBe('https://dashboard.connekyt.com/user/client/payments?cardReturn=1');
  });
  it('is forgotten after two hours', () => {
    start();
    expect(waitingCardPayment(Date.now() + 3 * 3600_000)).toBeNull();
  });
  it('no checkout opens the provider in a late new tab any more', () => {
    const hits = execSync('git grep -nE "window\\.open\\([^)]*paymentUrl" -- app lib || true', { encoding: 'utf8' });
    expect(hits).toBe('');
  });
});

describe('coming back', () => {
  it('shows nothing when no card payment is waiting', async () => {
    await show();
    expect(host.textContent).toBe('');
    expect(poll).not.toHaveBeenCalled();
  });
  it('checks first and warns against paying twice, then confirms and cleans up', async () => {
    window.history.replaceState(null, '', '/user/client/payments?tab=due&cardReturn=1');
    start();
    await show();
    expect(poll.mock.calls[0][0]).toBe('R1');
    expect(host.textContent).toContain('do not pay again');
    expect(window.location.search).toBe('?tab=due');
    await act(async () => cb.onSuccess());
    expect(host.textContent).toContain('Payment received');
    expect(waitingCardPayment()).toBeNull();
  });
  it('when it cannot be confirmed it never says failed and never offers to pay again', async () => {
    start();
    await show();
    await act(async () => cb.onError());
    expect(host.textContent).toContain('may still have been charged');
    expect(host.textContent).not.toMatch(/try again|did not go through/i);
  });
  it('a real failure says so', async () => {
    start();
    await show();
    await act(async () => cb.onFailure());
    expect(host.textContent).toContain('did not go through');
  });
});
