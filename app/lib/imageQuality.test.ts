import { describe, expect, it, vi } from 'vitest';
import { isBelowFloor, qualityMessage, screenImages } from './imageQuality';

describe('image quality (on device)', () => {
  it('uses the same floors as the server, by megapixels', () => {
    expect(isBelowFloor(1920, 1080, 'delivery')).toBe(false);   // 2.07 MP
    expect(isBelowFloor(1600, 1200, 'delivery')).toBe(true);    // 1.92 MP
    expect(isBelowFloor(1280, 720, 'delivery')).toBe(true);
    expect(isBelowFloor(1080, 1920, 'delivery')).toBe(false);   // portrait is fine
    expect(isBelowFloor(1280, 400, 'cover')).toBe(false);
    expect(isBelowFloor(600, 300, 'cover')).toBe(true);
    expect(isBelowFloor(320, 320, 'profile')).toBe(false);
    expect(isBelowFloor(200, 200, 'profile')).toBe(true);
  });
  it('words the refusal like the server', () => {
    const m = qualityMessage([{ name: 'a.jpg', width: 800, height: 600 }], 'delivery');
    expect(m).toContain('a.jpg (800x600)');
    expect(m).toContain('2 MP (about 1920x1080 (Full HD))');
    expect(m).not.toMatch(/[–—]/);
  });
  it('lets non-images and undecodable files through for the server to judge', async () => {
    vi.stubGlobal('createImageBitmap', () => Promise.reject(new Error('undecodable')));
    vi.stubGlobal('Image', class { set src(_v: string) { setTimeout(() => (this as unknown as { onerror: () => void }).onerror(), 0); } });
    const v = new File(['x'], 'clip.mp4', { type: 'video/mp4' });
    const bad = new File(['not an image'], 'x.jpg', { type: 'image/jpeg' });
    const r = await screenImages([v, bad], 'delivery');
    expect(r.ok).toHaveLength(2);
    expect(r.message).toBeNull();
  });
});
