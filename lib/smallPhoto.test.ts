// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { showOriginal, smallOf } from './smallPhoto';

describe('small copies of photos', () => {
  it('lie beside the originals, always as jpg', () => {
    expect(smallOf('https://b/uploads/gallery/images/a b-1.PNG')).toBe('https://b/uploads/gallery/thumbs/a b-1.jpg');
    expect(smallOf('/api/proxy/uploads/gallery/images/x.jpeg?v=2')).toBe('/api/proxy/uploads/gallery/thumbs/x.jpg?v=2');
  });
  it('exist only for gallery photos', () => { for (const u of ['/uploads/profiles/x.jpg', 'https://x.r2.cloudflarestorage.com/a.jpg', '/uploads/gallery/thumbs/x.jpg', '']) expect(smallOf(u)).toBe(u); });
  it('give way to the original once when they are missing', () => {
    const img = document.createElement('img'), whole = '/uploads/gallery/images/x.png'; img.src = smallOf(whole);
    expect(showOriginal(img, whole)).toBe(true); expect(img.getAttribute('src')).toBe(whole); expect(showOriginal(img, whole)).toBe(false);
  });
});
