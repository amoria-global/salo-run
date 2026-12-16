import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fetchMock = vi.fn();
const logout = vi.fn();
vi.mock('@/app/providers/AuthProvider', () => ({
  dashboardAuthFetch: (...a: unknown[]) => fetchMock(...a),
  useDashboardAuth: () => ({ logout }),
}));
vi.mock('@/lib/api', () => ({ getApiUrl: () => 'https://api.test' }));
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ t: (s: string) => s }) }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a>,
}));

import DeleteAccountSection from './DeleteAccountSection';

/**
 * ACC-04 / ACC-05. The section asks the server what is in the way and shows it with a link per reason; the button stays
 * off until nothing is in the way and DELETE is typed; a refusal from the server fills the same list; success signs out.
 */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const json = (status: number, body: unknown) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) });
const wallet = { code: 'WALLET_BALANCE', area: 'wallet', count: 1, message: 'You still have money in your wallet. Withdraw it first.' };
const booking = { code: 'OPEN_BOOKING', area: 'bookings', count: 2, message: 'You have a booking that is not finished.' };

let host: HTMLDivElement;
let root: Root;
let check: () => unknown;
let del: () => Promise<unknown>;

beforeEach(() => {
  check = () => ({ action: 1, data: { canDelete: true, blockers: [] } });
  del = () => json(200, { action: 1, message: 'gone' });
  fetchMock.mockImplementation((url: string, init?: RequestInit) =>
    init?.method === 'DELETE' ? del() : json(200, check()),
  );
  logout.mockReset();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  fetchMock.mockReset();
});

async function mount(role: 'client' | 'photographer' | 'event-coordinator' = 'client') {
  await act(async () => { root.render(<DeleteAccountSection role={role} />); });
}
const deleteBtn = () => Array.from(host.querySelectorAll('button')).find((b) => /Permanently delete/.test(b.textContent || ''))!;
async function type(value: string) {
  const input = host.querySelector('input')!;
  await act(async () => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

describe('DeleteAccountSection', () => {
  it('asks the server first and shows each reason with a link to the page that fixes it', async () => {
    check = () => ({ action: 1, data: { canDelete: false, blockers: [wallet, booking] } });
    await mount('photographer');
    expect(fetchMock.mock.calls[0][0]).toBe('https://api.test/api/remote/customer/profile/deletion-check');
    const text = host.textContent || '';
    expect(text).toContain('Finish these first');
    expect(text).toContain(wallet.message);
    expect(text).toContain(booking.message);
    const links = Array.from(host.querySelectorAll('a')).map((a) => [a.textContent?.trim(), a.getAttribute('href')]);
    expect(links).toEqual([
      ['Open wallet', '/user/photographer/wallet'],
      ['Open bookings', '/user/photographer/events'],
    ]);
  });

  it('keeps the button off while anything is in the way, even with DELETE typed', async () => {
    check = () => ({ action: 1, data: { canDelete: false, blockers: [wallet] } });
    await mount();
    await type('DELETE');
    expect(deleteBtn().disabled).toBe(true);
  });

  it('with nothing in the way the button turns on only after DELETE is typed', async () => {
    await mount();
    expect(host.textContent).not.toContain('Finish these first');
    expect(deleteBtn().disabled).toBe(true);
    await type('delete');
    expect(deleteBtn().disabled).toBe(false);
  });

  it('a refusal from the server fills the list instead of showing an error', async () => {
    del = () => json(409, { action: 0, errorCode: 'ACCOUNT_DELETE_BLOCKED', message: 'Your account can\'t be deleted yet.', blockers: [booking] });
    await mount();
    await type('DELETE');
    await act(async () => { deleteBtn().click(); });
    expect(host.textContent).toContain(booking.message);
    expect(logout).not.toHaveBeenCalled();
    expect(deleteBtn().disabled).toBe(true);
  });

  it('a success signs the person out', async () => {
    await mount();
    await type('DELETE');
    await act(async () => { deleteBtn().click(); });
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('any other failure shows the server message and signs nobody out', async () => {
    del = () => json(500, { action: 0, message: 'We could not finish that.' });
    await mount();
    await type('DELETE');
    await act(async () => { deleteBtn().click(); });
    expect(host.textContent).toContain('We could not finish that.');
    expect(logout).not.toHaveBeenCalled();
  });

  it('an unreadable check does not block, because the server checks again on delete', async () => {
    fetchMock.mockImplementation((url: string, init?: RequestInit) =>
      init?.method === 'DELETE' ? del() : Promise.reject(new Error('offline')),
    );
    await mount();
    await type('DELETE');
    expect(deleteBtn().disabled).toBe(false);
  });
});
