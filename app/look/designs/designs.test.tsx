// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/app/context/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', t: (s: string) => s }) }));

import type { PbPhoto } from '@/lib/photobooks';
import { pagesOf } from '../books/pages';
import Hang from './Hang';
import { Designs } from './Picker';
import { DESIGNS, DESIGN_WORDS, useAccountDesign, useDesign } from './designs';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let roots: Root[] = [];
beforeEach(() => localStorage.clear());
afterEach(() => { act(() => roots.forEach((r) => r.unmount())); roots = []; document.body.innerHTML = ''; });
const show = (x: ReactNode) => { const box = document.body.appendChild(document.createElement('div')), root = createRoot(box); roots.push(root); act(() => root.render(x)); return box; };
const use = (...args: Parameters<typeof useDesign>) => { const now = {} as { current: ReturnType<typeof useDesign> }; function Probe() { now.current = useDesign(...args); return null; } show(<Probe />); return now; };
const button = (name: string) => [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === name)!;
const radio = (name: string) => [...document.querySelectorAll('label')].find((l) => l.textContent!.includes(name))!.querySelector('input')!;
const key = (k: string) => act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); });
const where = () => document.querySelector('[role=status]')!.textContent;
const shots = Array.from({ length: 400 }, (_, i) => ({ id: `p${i}`, src: `/p${i}.jpg`, caption: i ? null : 'First look' }));

describe('which design somebody sees', () => {
  it('begins with what the owner chose, and with its own look when nothing or something unknown was chosen', () => {
    expect(use('book', 'b1', 'oak').current.design).toBe('oak');
    expect(use('book', 'b1', 'gallery-wall').current.design).toBe('own');
    expect(use('book', 'b1', null).current.design).toBe('own');
  });
  it('is saved for everybody by the owner, and then leaves nothing here that could hide a later choice', async () => {
    const save = vi.fn().mockResolvedValue(null), result = use('book', 'b1', 'grid', save);
    await act(() => result.current.choose('leather'));
    expect(save).toHaveBeenCalledWith('leather'); expect(result.current.design).toBe('leather'); expect(localStorage.length).toBe(0);
  });
  it('says so when it could not be saved for everybody, and still keeps it here', async () => {
    const result = use('book', 'b1', 'grid', () => Promise.reject(new Error('no')));
    await act(() => result.current.choose('oak'));
    expect(result.current).toMatchObject({ design: 'oak', failed: true, busy: false }); expect(localStorage.getItem('ck_design:book:b1')).toBe('oak');
  });
  it('is only for this device when somebody else owns it, and only for this one', async () => {
    const result = use('album', 'a1', null);
    await act(() => result.current.choose('black'));
    expect(use('album', 'a1', null).current.design).toBe('black');
    expect(use('album', 'a2', null).current.design).toBe('own');
  });
});

describe('how somebody sees an album, on every device of theirs', () => {
  const useIt = (saved: string | null | undefined, save = vi.fn().mockResolvedValue(null)) => { const now = {} as { current: ReturnType<typeof useAccountDesign> }; function Probe() { now.current = useAccountDesign('a1', saved, save); return null; } show(<Probe />); return Object.assign(now, { save }); };
  it('is what the account says, not what this device remembers from before', () => { localStorage.setItem('ck_design:album:a1', 'oak'); expect(useIt('leather').current.design).toBe('leather'); expect(localStorage.getItem('ck_design:album:a1')).toBe('leather'); });
  it('is what this device remembers while the account has not answered, so nothing jumps', () => { localStorage.setItem('ck_design:album:a1', 'oak'); expect(useIt(undefined).current.design).toBe('oak'); });
  it('is saved with the account at once', async () => { const x = useIt(null); await act(() => x.current.choose('instant')); expect(x.save).toHaveBeenCalledWith('instant'); expect(x.current).toMatchObject({ design: 'instant', failed: false, busy: false }); });
  it('stays on this device, and says so, when the account cannot be reached', async () => { const x = useIt(null, vi.fn().mockRejectedValue(new Error('no'))); await act(() => x.current.choose('black')); expect(x.current).toMatchObject({ design: 'black', failed: true }); expect(localStorage.getItem('ck_design:album:a1')).toBe('black'); });
});

describe('choosing', () => {
  it('offers every design by name, for a book and for an album', () => {
    const pick = vi.fn(); show(<Designs kind="album" design="own" photos={['/a.jpg']} onChoose={pick} />);
    expect([...document.querySelectorAll('input')]).toHaveLength(DESIGNS.length);
    expect(radio('Clean wall').checked).toBe(true);
    act(() => radio('Oak frames').click()); expect(pick).toHaveBeenCalledWith('oak');
  });
  it('has a name and a line for every design in all three languages', () => {
    for (const w of Object.values(DESIGN_WORDS)) expect(Object.keys(w.names).sort()).toEqual(['black', 'instant', 'leather', 'magazine', 'oak', 'ownAlbum', 'ownBook']);
  });
});

describe('walking past the photos', () => {
  it('gives each photo its own frame, draws only what is near, and goes on with the arrows', () => {
    const close = vi.fn(), container = show(<Hang design="oak" shots={shots} start={0} name="Aline And Eric" locked="Locked" onClose={close} />);
    const frames = () => [...container.querySelectorAll('.fpr')];
    expect(frames().length).toBeLessThan(10); expect(frames().every((f) => f.querySelectorAll('img').length === 1)).toBe(true);
    expect(where()).toBe('1 of 400'); expect(button('Photo before').disabled).toBe(true);
    key('ArrowRight'); expect(where()).toBe('2 of 400');
    key('End'); expect(where()).toBe('400 of 400');
    key('Escape'); expect(close).toHaveBeenCalled();
  });
  it('knows which photo stands in front when something is done with it', () => {
    const save = vi.fn(); show(<Hang design="black" shots={shots} start={7} name="x" locked="" acts={(i) => <button onClick={() => save(i)}>Save</button>} onClose={() => {}} />);
    act(() => button('Next photo').click()); act(() => button('Save').click()); expect(save).toHaveBeenCalledWith(8);
  });
});

it('loses no photo and changes no order, whatever the design', () => {
  const photos = Array.from({ length: 47 }, (_, i) => ({ id: `p${i}` }) as PbPhoto);
  for (const layout of ['grid', 'gallery-wall', ...DESIGNS]) expect(pagesOf({ photos, layout }).flatMap((p) => ('photos' in p ? p.photos : [])).map((p) => p.id), layout).toEqual(photos.map((p) => p.id));
});
it('uses frame pictures that are there', () => {
  for (const [, f] of readFileSync('app/look/designs/designs.css', 'utf8').matchAll(/url\((\/made\/[^)]+)\)/g)) expect(() => readFileSync(`public${f}`), f).not.toThrow();
});
