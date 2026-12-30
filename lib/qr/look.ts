/**
 * The look a host gave to the QR codes of an event: their logo, a colour, a shape, a few words. The server decides what is allowed, so that
 * every code still scans, and no look can change what a code opens. Anything that goes wrong here means the Connekyt look, never no code.
 */
import { PLAIN, type QrLook, type QrShape } from './brandedQr';

const COLOUR = /^#[0-9A-F]{6}$/i, LOGO = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/, SHAPES: QrShape[] = ['SQUARE', 'SOFT', 'DOTS'];

/** Reads the answer of the server and keeps out whatever is not a look. */
export function readLook(d: unknown): QrLook {
  const o = (d ?? {}) as Record<string, unknown>;
  return {
    custom: o.custom === true, forAll: o.forAll === true,
    logo: typeof o.logo === 'string' && LOGO.test(o.logo) ? o.logo : null,
    colour: typeof o.colour === 'string' && COLOUR.test(o.colour) ? o.colour : PLAIN.colour,
    shape: SHAPES.includes(o.shape as QrShape) ? (o.shape as QrShape) : 'SQUARE',
    caption: typeof o.caption === 'string' && o.caption.trim() ? o.caption.trim().slice(0, 28) : null,
  };
}

const kept = new Map<string, Promise<QrLook>>();
export const forgetLook = (eventId?: string) => { if (eventId) kept.delete(eventId); else kept.clear(); };

export function lookOf(eventId: string, base: string, f: typeof fetch = fetch): Promise<QrLook> {
  let k = kept.get(eventId);
  if (!k) {
    k = f(`${base.replace(/\/+$/, '')}/api/remote/public/events/${encodeURIComponent(eventId)}/qr-design`).then((r) => r.json()).then((b: { action?: number; data?: unknown }) => (b?.action === 1 ? readLook(b.data) : PLAIN)).catch(() => { kept.delete(eventId); return PLAIN; });
    kept.set(eventId, k);
  }
  return k;
}
