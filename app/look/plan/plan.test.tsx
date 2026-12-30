// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));
import Plan, { Ways } from './Plan';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
const base = { body: null, saving: false, sending: false, working: null, money: 'RWF', error: null, asked: 0, resume: null, onBack: vi.fn(), onNext: vi.fn(), onPublish: vi.fn(), onDone: vi.fn(), onClose: vi.fn() };
const show = (x: React.ReactNode) => { root = createRoot(document.body.appendChild(document.createElement('div'))); act(() => root.render(x)); };
const button = (t: string) => [...document.querySelectorAll('button')].find((b) => b.textContent === t);
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; vi.clearAllMocks(); });

it('says where somebody is, and goes on', () => {
  show(<Plan {...base} step={2}><p>inside</p></Plan>);
  expect(document.querySelector('[role=status]')!.textContent).toBe('Step 2 of 5, Photos and prints'); expect(document.body.textContent).toContain('inside');
  act(() => button('Go on')!.click()); expect(base.onNext).toHaveBeenCalledOnce(); expect(button('Send it to photographers')).toBeUndefined();
});
it('sends only at the end, and not twice', () => {
  show(<Plan {...base} step={5}>x</Plan>); act(() => button('Send it to photographers')!.click()); expect(base.onPublish).toHaveBeenCalledOnce();
  act(() => root.render(<Plan {...base} step={5} sending>x</Plan>)); expect(button('Sending')!.disabled).toBe(true);
});
it('does not promise anybody when nobody fits', () => {
  show(<Plan {...base} step="done" asked={0}>x</Plan>); expect(document.body.textContent).toContain('Nobody fits yet');
  act(() => root.render(<Plan {...base} step="done" asked={1}>x</Plan>)); expect(document.body.textContent).toContain('One photographer has been asked.');
});
it('offers to go on with what was begun', () => {
  const yes = vi.fn(), no = vi.fn(); show(<Plan {...base} step="session" resume={{ what: 'Wedding', where: 'musanze', step: 3, dropping: false, yes, no }}>x</Plan>);
  expect(document.body.textContent).toContain('You began to plan Wedding in Musanze. You were at step 3.'); act(() => button('Go on')!.click()); expect(yes).toHaveBeenCalled();
});
it('asks first whether to choose or to be found', () => { const find = vi.fn(), ask = vi.fn(); show(<Ways onFind={find} onAsk={ask} onClose={() => {}} />); act(() => document.querySelectorAll<HTMLButtonElement>('.pl-ways button')[1].click()); expect(ask).toHaveBeenCalled(); expect(find).not.toHaveBeenCalled(); });
