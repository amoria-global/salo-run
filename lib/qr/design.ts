/** Keeping a host's look for the codes of an event. The server checks everything again (backend EventQrService); this only makes the first try fit. */
import { readLook, forgetLook } from './look';
import type { QrLook } from './brandedQr';

type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;
export const CAPTION_MAX = 28, LOGO_MAX = 5 * 1024 * 1024, MIN_CONTRAST = 4.5;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** How far a colour stands off from white: 21 is black, 1 is white. */
export function onWhite(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}
/** The same colour, as light as phones can still read it. */
export function readable(hex: string): string {
  let c = rgb(hex), out = hex;
  for (let i = 0; i < 60 && onWhite(out) < MIN_CONTRAST + 0.05; i++) { c = c.map((v) => Math.floor(v * 0.95)); out = `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`; }
  return out.toUpperCase();
}

/** The chosen picture as it will sit in the code: whole, in a square of 256 pixels. */
export function squareLogo(file: File): Promise<string> {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), i = new Image();
    i.onerror = () => { URL.revokeObjectURL(url); no(new Error('unreadable')); };
    i.onload = () => { const c = document.createElement('canvas'), g = c.getContext('2d'), k = 256 / Math.max(i.width, i.height, 1); c.width = c.height = 256; if (!g || !i.width) { no(new Error('unreadable')); return; } g.imageSmoothingQuality = 'high'; g.drawImage(i, (256 - i.width * k) / 2, (256 - i.height * k) / 2, i.width * k, i.height * k); URL.revokeObjectURL(url); ok(c.toDataURL('image/png')); };
    i.src = url;
  });
}

const at = (api: string, eventId: string) => `${api.replace(/\/+$/, '')}/api/remote/customer/events/${encodeURIComponent(eventId)}/qr-design`;
async function answer(res: Response): Promise<QrLook> {
  const b = (await res.json().catch(() => ({}))) as { action?: number; message?: string; data?: unknown };
  if (!res.ok || b.action !== 1) throw new Error(b.message || '');
  return readLook(b.data);
}
/** The look to begin with, or null when this person did not make the event: then they may share the codes and not change them. */
export async function loadDesign(api: string, f: Fetcher, eventId: string): Promise<QrLook | null> { try { return await answer(await f(at(api, eventId))); } catch { return null; } }
export async function saveDesign(api: string, f: Fetcher, eventId: string, look: QrLook, logo: File | 'keep' | 'remove', forAll: boolean): Promise<QrLook> {
  const form = new FormData();
  if (logo === 'remove') form.append('removeLogo', 'true'); else if (logo !== 'keep') form.append('logo', logo);
  form.append('colour', look.colour); form.append('shape', look.shape); form.append('caption', look.caption ?? ''); form.append('forAll', String(forAll));
  const saved = await answer(await f(at(api, eventId), { method: 'POST', body: form })); forgetLook(); return saved;
}
export async function resetDesign(api: string, f: Fetcher, eventId: string, forAll: boolean): Promise<QrLook> { const l = await answer(await f(`${at(api, eventId)}?forAll=${forAll}`, { method: 'DELETE' })); forgetLook(); return l; }
