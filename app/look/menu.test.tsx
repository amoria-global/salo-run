import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CURRENCY_FLAG_MAP } from '@/lib/currencyFlag';
import Menu from './Menu';

vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
let host: HTMLDivElement, root: Root;
const change = vi.fn(), outside = vi.fn();
beforeEach(() => { change.mockReset(); outside.mockReset(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); document.addEventListener('keydown', outside); });
afterEach(() => { act(() => root.unmount()); host.remove(); document.removeEventListener('keydown', outside); });
const field = () => host.querySelector<HTMLButtonElement>('.pk')!, rows = () => [...host.querySelectorAll<HTMLElement>('[role=option]')];
const key = (k: string) => act(async () => { field().dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); });
const show = (el: React.ReactElement) => act(async () => root.render(el));
const money = <Menu money label="Currency" value="KES" onChange={change} options={['ZMW', 'KES', 'USD', 'ETB', 'RWF']} />;

describe('the menu of the platform', () => {
  it('shows money with its real flag and its name, the most used first', async () => {
    await show(money); expect(field().querySelector('img')!.getAttribute('src')).toBe('/flags/ke.svg'); expect(rows()).toHaveLength(0);
    await act(async () => field().click());
    expect(rows().map((r) => r.querySelector('b')!.textContent)).toEqual(['RWF', 'USD', 'ETB', 'KES', 'ZMW']);
    expect(rows().every((r) => r.querySelector('img'))).toBe(true); expect(rows()[1].textContent).toMatch(/USDUS Dollar/); expect(rows()[3].getAttribute('aria-selected')).toBe('true');
    await act(async () => rows()[0].click()); expect(change).toHaveBeenCalledExactlyOnceWith('RWF'); expect(rows()).toHaveLength(0);
  });
  it('is walked with the keyboard, and closes without closing the window around it', async () => {
    await show(money); await key('ArrowDown'); await key('ArrowDown'); expect(field().getAttribute('aria-activedescendant')).toBe(rows()[4].id); await key('Home'); await key('Enter'); expect(change).toHaveBeenLastCalledWith('RWF');
    await key('u'); await key('Enter'); expect(change).toHaveBeenLastCalledWith('USD');
    await key('ArrowDown'); outside.mockReset(); await key('Escape'); expect(rows()).toHaveLength(0); expect(outside).not.toHaveBeenCalled();
  });
  it('sits in the label of its field: a press on a row does not press the button again', async () => {
    await show(<label>City<Menu value="" onChange={change} options={[{ value: '', label: 'Any city' }, 'Huye']} /></label>);
    await act(async () => field().click()); await act(async () => rows()[1].click()); expect(change).toHaveBeenCalledWith('Huye'); expect(rows()).toHaveLength(0);
  });
  it('has the picture of every flag it can ask for', () => { for (const c of Object.values(CURRENCY_FLAG_MAP)) expect(existsSync(`public/flags/${c}.svg`), c).toBe(true); });
  it('is the only menu of the redesigned pages: no plain list of the browser comes back', () => {
    const all = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => f.isDirectory() ? all(join(d, f.name)) : [join(d, f.name)]);
    expect(all('app/look').filter((f) => f.endsWith('.tsx') && !f.includes('.test.') && readFileSync(f, 'utf8').includes('<select'))).toEqual([]);
  });
});
