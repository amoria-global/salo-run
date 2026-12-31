// @vitest-environment happy-dom
import { readFileSync } from 'fs';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mapPb } from '@/lib/photobooks';
import { Front } from '../designs/Volume';
import { Cover } from './Box';

let host: HTMLElement, root: Root;
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
const book = (coverImage: string | null, ...photos: string[]) => ({ ...mapPb({ id: 'x', name: 'audit-test', status: 'COMPLETED', coverImage }), photos: photos.map((url, i) => ({ id: `${i}`, url })) }) as ReturnType<typeof mapPb>;
const img = () => host.querySelector('img'), fail = () => act(async () => { img()!.dispatchEvent(new Event('error')); });

describe('the front of a book', () => {
  it('takes no cover that is not an address', () => { expect(book('img1.jpg').coverImage).toBeUndefined(); expect(book(null).coverImage).toBeUndefined(); expect(book('https://c/a.jpg').coverImage).toBe('https://c/a.jpg'); });
  it('goes on to the photos of the book when a picture is gone, and stands without one at the end', async () => {
    await act(async () => root.render(<Cover book={book('https://c/gallery/images/a.jpg', 'https://c/b.jpg')} />));
    expect(img()!.src).toBe('https://c/gallery/thumbs/a.jpg'); await fail(); expect(img()!.src).toBe('https://c/gallery/images/a.jpg'); await fail(); expect(img()!.src).toBe('https://c/b.jpg'); await fail();
    expect(img()).toBeNull(); expect(host.querySelector('.cv-pic')).toBeNull(); expect(host.querySelector('.cv[data-bare] b')!.textContent).toBe('Audit-Test');
  });
  it('does the same on the other designs', async () => { await act(async () => root.render(<Front design="magazine" book={book('https://c/a.jpg')} />)); await fail(); expect(img()).toBeNull(); });
});
it('the search above the letters keeps its height, for the list is a column', () => { expect(readFileSync('app/look/kit.css', 'utf8')).toMatch(/\.ib-list > \.kt-find \{ flex: none;/); });
