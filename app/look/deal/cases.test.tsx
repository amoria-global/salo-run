// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { costsOf } from '../pay/costs';

const ask = vi.hoisted(() => vi.fn());
vi.mock('@/app/providers/AuthProvider', () => ({ dashboardAuthFetch: ask, useDashboardAuth: () => ({ user: { id: 'u1' } }) }));
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
vi.mock('@/app/context/CurrencyContext', () => ({ useCurrency: () => ({}) }));
vi.mock('@/lib/api', () => ({ getApiUrl: () => '' }));
import Cases, { type Case, type Look } from './Cases';

const look = (more: Partial<Look> = {}): Look => ({ on: true, party: 'CLIENT', cancel: { possible: true, why: null, percent: 50, rule: '3_TO_7_DAYS', paid: 300000, back: 150000, currency: 'RWF' }, canComplain: true, cases: [], ...more });
const one = (more: Partial<Case> = {}): Case => ({ id: 'k1', number: 'BC-2027-001001', kind: 'COMPLAINT', status: 'OPEN', openedBy: 'CLIENT', note: 'They came two hours late.', answerDue: '2027-01-09T10:00:00Z', canAnswer: false, canWithdraw: true, ...more });
const json = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body });
let host: HTMLElement, root: Root;
const done = vi.fn(), onOpen = vi.fn();
const show = (l: Look | null, open: 'cancel' | 'complain' | null = null) => act(async () => root.render(<Cases look={l} eventId="e1" open={open} onOpen={onOpen} done={done} />));
const press = (word: string) => act(async () => { [...document.querySelectorAll('button')].find((b) => b.textContent === word)!.click(); await new Promise((r) => setTimeout(r, 5)); });
const type = (v: string) => act(async () => { const el = document.querySelector('textarea')!; Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); });
const page = () => document.body.textContent ?? '';

beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; [ask, done, onOpen].forEach((f) => f.mockReset()); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

describe('cancelling', () => {
  it('says what goes back before anybody presses, in each of the five situations', async () => {
    const say = async (o: Partial<Look['cancel']>, party: Look['party'] = 'CLIENT') => { await show(look({ party, cancel: { ...look().cancel, ...o } }), 'cancel'); return page(); };
    expect(await say({ percent: 100, back: 300000 })).toMatch(/You get RWF 300,000 back, everything/);
    expect(await say({})).toMatch(/half goes back: RWF 150,000/);
    expect(await say({ percent: 0, back: 0 })).toMatch(/nothing goes back/);
    expect(await say({ percent: 100, paid: 0, back: 0 })).toMatch(/Nothing has been paid yet/);
    expect(await say({ percent: 100, back: 300000 }, 'PHOTOGRAPHER')).toMatch(/The client gets everything back: RWF 300,000/);
  });
  it('sends the percentage that was shown, so the server can refuse when the clock has moved on', async () => {
    await show(look(), 'cancel'); ask.mockResolvedValue(json({ action: 1, data: {} })); await press('Yes, cancel it');
    expect(ask.mock.calls[0][0]).toBe('/api/remote/booking-cases/event/e1/cancel');
    expect(JSON.parse(ask.mock.calls[0][1].body)).toEqual({ reason: 'OTHER', note: '', percent: 50 });
    expect(done).toHaveBeenCalledOnce();
  });
  it('never says that nothing changed when the answer got lost', async () => {
    await show(look(), 'cancel'); ask.mockRejectedValue(new Error('network')); await press('Yes, cancel it');
    expect(page()).toMatch(/cannot see yet whether it arrived/); expect(page()).not.toMatch(/Nothing has changed/); expect(done).not.toHaveBeenCalled();
  });
});

describe('complaining', () => {
  it('asks for a few words before it sends', async () => {
    await show(look(), 'complain'); await press('Send'); expect(ask).not.toHaveBeenCalled(); expect(page()).toMatch(/Write a little more/);
    await type('They came two hours late and left early.'); ask.mockResolvedValue(json({ action: 1, data: {} })); await press('Send');
    expect(JSON.parse(ask.mock.calls[0][1].body)).toEqual({ reason: 'OTHER', note: 'They came two hours late and left early.' });
  });
  it('lets the other side answer, and only the one who complained take it back', async () => {
    await show(look({ party: 'PHOTOGRAPHER', cases: [one({ canAnswer: true, canWithdraw: false })] }));
    expect(page()).toMatch(/Answer by/); expect(page()).toMatch(/They say/); expect(page()).not.toMatch(/Take the complaint back/);
    await show(look({ cases: [one()] })); expect(page()).toMatch(/The other side can answer until/); expect(page()).toMatch(/Take the complaint back/);
  });
  it('says what was decided and that the money is on its way', async () => {
    await show(look({ cases: [one({ status: 'DECIDED', percent: 20, decision: 'Some photos are too dark.', canWithdraw: false })] }));
    expect(page()).toMatch(/20 percent of what was paid goes back/); expect(page()).toMatch(/Some photos are too dark/);
  });
});

it('shows nothing while the rules are not in force, or with an older server', async () => {
  for (const l of [null, look({ on: false, cases: [one()] })]) { await show(l, 'cancel'); expect(host.textContent).toBe(''); }
});
it('rounds the costs of a payment up to what the money has', () => {
  expect([costsOf(5000, 0.03, 'RWF'), costsOf(1050, 0.03, 'RWF'), costsOf(10, 0.03, 'USD'), costsOf(9.99, 0.03, 'USD')]).toEqual([150, 32, 0.3, 0.3]);
});
