// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { contractPath } from '@/lib/xentripay';
import type { Deal } from './deal';

const ask = vi.hoisted(() => vi.fn());
vi.mock('@/app/providers/AuthProvider', () => ({ dashboardAuthFetch: ask, useDashboardAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/context/CurrencyContext', () => ({ useCurrency: () => ({}) }));
vi.mock('@/lib/api', () => ({ getApiUrl: () => '' }));
import DealPage from './DealPage';
import DealNote from './DealNote';
import { isFullName, isShut, payableNow, pieces } from './deal';

const deal = (more: Partial<Deal> = {}): Deal => ({ id: 'c1', number: 'CK-2027-001001', status: 'OPEN', required: true, party: 'CLIENT', myName: 'Aline Uwase', eventId: 'e1', eventTitle: 'wedding', sha256: 'abc', text: { en: '# Contract\n\n## 1. Who\nThe **Client** <b>x</b>\n- one\n- two\n| a | b |\n| c | d |\n# Part A', fr: '# Contrat', es: '# Contrato' }, signatures: [], canSign: true, ...more });
const json = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body, headers: new Headers() });
let host: HTMLElement, root: Root;
const wait = () => act(async () => { await new Promise((r) => setTimeout(r, 5)); });
const show = async (d: unknown, status = 200) => { ask.mockImplementation(async (_: string, o?: RequestInit) => (o?.method === 'POST' ? json({ action: 0 }, 500) : json(d ? { action: 1, data: d } : { action: 0 }, status))); await act(async () => root.render(<DealPage role="client" id={`e${Math.random()}`} byEvent />)); await wait(); };
const type = (el: HTMLInputElement, v: string) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });
const press = (el: Element | null | undefined) => act(async () => { (el as HTMLElement).click(); });
const submit = async () => { await act(async () => { host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); }); await wait(); };
const alert = () => host.querySelector('[role="alert"]')?.textContent ?? '';
const posts = () => ask.mock.calls.filter(([, o]) => o?.method === 'POST');

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; ask.mockReset(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

describe('what can be paid now', () => {
  const bill = (eventId: string, more: object = {}) => ({ eventId, paymentType: 'BOOKING', paidAmount: 0, ...more });
  it('leaves out a first payment that waits for the answer or a signature, and nothing else', async () => {
    const at: Record<string, unknown> = { open: deal(), wait: { status: 'WAITING_FOR_ANSWER', required: true }, signed: deal({ status: 'SIGNED' }), old: { status: 'NONE', required: false } };
    ask.mockImplementation(async (u: string) => json({ action: 1, data: at[u.split('/').pop()!] }));
    const left = await payableNow([bill('open'), bill('wait'), bill('signed'), bill('old'), bill('open', { paymentType: 'PHOTOBOOK_EXTRAS' })]);
    expect(left.map((x) => `${x.eventId} ${x.paymentType}`)).toEqual(['signed BOOKING', 'old BOOKING', 'open PHOTOBOOK_EXTRAS']);
  });
  it('keeps the bill where the server gives no answer, and does not ask about one that is partly paid', async () => {
    ask.mockRejectedValueOnce(new Error('gone')).mockResolvedValueOnce(json({ action: 0 }, 404));
    expect(await payableNow([bill('a'), bill('b'), bill('c', { paidAmount: 5 })])).toHaveLength(3); expect(ask).toHaveBeenCalledTimes(2);
  });
});

describe('the paper', () => {
  it('knows the six signs and nothing else', () => {
    expect(pieces(deal().text.en).map((p) => p.kind)).toEqual(['title', 'clause', 'line', 'points', 'table', 'part']);
  });
  it('shows markup in a name as plain letters', async () => {
    await show(deal());
    expect(host.querySelector('.dl-paper')!.textContent).toContain('<b>x</b>');
    expect(host.querySelector('.dl-paper p b')!.textContent).toBe('Client');
  });
});

describe('signing', () => {
  it('asks for a full name, every point and the answer about the portfolio, and sends nothing before', async () => {
    await show(deal());
    await submit(); expect(alert()).toMatch(/first and last name/);
    await type(host.querySelector('.dl-sign input')!, 'Aline'); await submit(); expect(alert()).toMatch(/first and last name/);
    await type(host.querySelector('.dl-sign input')!, 'Aline Uwase'); await submit(); expect(alert()).toMatch(/all three/);
    for (const b of host.querySelectorAll('input[type="checkbox"]')) await press(b);
    await submit(); expect(alert()).toMatch(/portfolio/);
    expect(posts()).toHaveLength(0);
  });
  const fill = async () => { await type(host.querySelector('.dl-sign input')!, 'Aline Uwase'); for (const b of host.querySelectorAll('input[type="checkbox"]')) await press(b); await press(host.querySelectorAll('input[type="radio"]')[1]); };
  it('signs the very text that was shown, with the answer that was given', async () => {
    await show(deal()); await fill();
    ask.mockImplementation(async () => json({ action: 1, data: deal({ canSign: false, signatures: [{ party: 'CLIENT', name: 'Aline Uwase', signedAt: '2027-01-04T09:30:00Z' }] }) }));
    await submit();
    expect(JSON.parse(posts()[0][1].body)).toEqual({ name: 'Aline Uwase', language: 'en', sha256: 'abc', read: true, adult: true, electronic: true, portfolio: false });
    expect(host.querySelector('.dl-say')!.textContent).toMatch(/photographer’s turn/);
    expect(host.querySelector('form')).toBeNull();
  });
  it('never says that nothing was signed when the answer got lost', async () => {
    await show(deal()); await fill();
    ask.mockRejectedValue(new Error('network')); await submit();
    expect(alert()).toMatch(/cannot see yet/); expect(alert()).not.toMatch(/Nothing was signed/);
  });
  it('says why when the server refuses', async () => {
    await show(deal()); await fill();
    ask.mockResolvedValue(json({ action: 0, message: 'The booking has changed. Open the contract again before you sign.' }, 400)); await submit();
    expect(alert()).toMatch(/has changed/);
  });
  it('does not ask a photographer about their own portfolio', async () => {
    await show(deal({ party: 'PHOTOGRAPHER' }));
    expect(host.querySelectorAll('input[type="radio"]')).toHaveLength(0);
  });
});

describe('the portfolio afterwards', () => {
  it('lets the client take back the yes, and only the client', async () => {
    await show(deal({ canSign: false, portfolioOk: true }));
    ask.mockResolvedValue(json({ action: 1, data: deal({ canSign: false, portfolioOk: false }) }));
    await press([...host.querySelectorAll('.dl-side button')].find((b) => b.textContent === 'No, none')); await wait();
    expect(ask.mock.calls.at(-1)).toEqual(['/api/remote/contracts/c1/portfolio', expect.objectContaining({ method: 'PUT', body: '{"ok":false}' })]);
    expect(host.textContent).toMatch(/remove them within 14 days/);
    await show(deal({ canSign: false, portfolioOk: true, party: 'PHOTOGRAPHER' }));
    expect(host.querySelector('#dl-show')).toBeNull();
  });
});

describe('where there is nothing to sign', () => {
  it('waits for the answer, or says there is none', async () => {
    await show({ status: 'WAITING_FOR_ANSWER', required: true }); expect(host.textContent).toMatch(/has not answered yet/);
    await show({ status: 'NONE', required: false }); expect(host.textContent).toMatch(/No contract for this booking/);
  });
  it('shows nothing on an event without one, or with a server that does not know contracts', async () => {
    for (const d of [null, { status: 'NONE' as const, required: false }]) { await act(async () => root.render(<DealNote deal={d} role="client" eventId="e1" />)); expect(host.textContent).toBe(''); }
  });
});

describe('the payment waits', () => {
  it('only where the server says so', () => {
    expect([null, { status: 'NONE' as const, required: false }, deal({ required: false }), deal({ status: 'SIGNED' })].map(isShut)).toEqual([false, false, false, false]);
    expect([{ status: 'WAITING_FOR_ANSWER' as const, required: true }, deal()].map(isShut)).toEqual([true, true]);
  });
  it('opens the contract inside the same dashboard, and nowhere else', () => {
    const no = { errorCode: 'CONTRACT_REQUIRED', eventId: '3f2a-1' };
    expect(contractPath(no, '/user/event-coordinator/payments')).toBe('/user/event-coordinator/contracts/event/3f2a-1');
    expect([contractPath({ ...no, eventId: '//evil.example' }, '/user/client'), contractPath({ errorCode: 'OTHER', eventId: 'x' }, '/user/client'), contractPath(no, '/'), contractPath(null, '/user/client')]).toEqual([null, null, null, null]);
  });
});

it('knows a full name in any alphabet, and an initial is not one', () => {
  expect(['Aline Uwase', 'José María Ruiz', 'Łucja Żak', '王小明 李四'].map(isFullName)).toEqual([true, true, true, true]);
  expect(['Aline', 'A B', '   ', 'Jo Li ', '12345 67'].map(isFullName)).toEqual([false, false, false, true, false]);
});
