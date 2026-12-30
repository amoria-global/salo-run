/**
 * The wish link and the QR for it. The link opens the wish page (/wish/<id>); the same link is
 * encoded by the mobile app (features/wishes/qrPng.ts), so a code saved on either platform scans to the same place.
 */
import { brandedQrPngDataUrl } from '@/lib/qr/brandedQr';
import { lookOf } from '@/lib/qr/look';
import { getApiUrl } from '@/lib/api';

export { wishLink } from '@/lib/wishes/wishPage';

/**
 * A PNG data URL of the code, with a quiet zone. With the event it is drawn in the look its host chose, else navy on white with the Connekyt
 * mark. On a page the words under it are left out (`words`), because the page has its own.
 */
export async function qrDataUrl(link: string, width = 480, eventId?: string, words = false): Promise<string> {
  const look = eventId ? await lookOf(eventId, getApiUrl()) : undefined;
  return brandedQrPngDataUrl(link, { width, look: look && !words ? { ...look, caption: null } : look });
}

/** Downloads the QR as a PNG file. */
export async function downloadQr(link: string, eventId: string): Promise<void> {
  const url = await qrDataUrl(link, 720, eventId, true);
  const a = document.createElement('a');
  a.href = url;
  a.download = `connekyt-wish-qr-${eventId.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24)}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
