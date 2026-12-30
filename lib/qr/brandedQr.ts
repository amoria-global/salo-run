/**
 * Every QR code the platform draws is made here: navy modules on white with the Connekyt logo icon in the middle.
 *
 * It still scans because of three rules, which tests pin:
 *   1. Error correction is always H (a third of the code can be lost).
 *   2. The white badge behind the logo covers about 21% of the code's width, under 5% of its modules, far inside what H
 *      repairs. Nothing outside the badge is touched, so the corner finder patterns and the timing lines stay whole.
 *   3. The code keeps a white margin (the quiet zone) around it.
 * The same maths is used by the mobile app (src/features/qr) and the backend (QrLogo) so a code looks the same everywhere.
 */
import QRCode from 'qrcode';
import { BRAND_MARK_DATA_URI } from './brandMark';

export const NAVY = '#083A85';
/** The badge's share of the code's width; the mark fills most of it. */
export const BADGE_SHARE = 0.21;
export const MARK_FILL = 0.84;

/** How a host's codes look (lib/qr/look.ts asks the server for it). Without one, a code has the Connekyt look. */
export type QrShape = 'SQUARE' | 'SOFT' | 'DOTS';
export interface QrLook { custom: boolean; forAll: boolean; /** A square PNG as a data address, or null for our mark. */ logo: string | null; colour: string; shape: QrShape; /** A few words under a saved or printed code. */ caption: string | null }
export const PLAIN: QrLook = { custom: false, forAll: false, logo: null, colour: NAVY, shape: 'SQUARE', caption: null };

export type BrandedQr = {
  /** Modules per side (no margin). */
  n: number;
  /** Side of the drawing in module units, margin included. */
  size: number;
  /** SVG path of the dark modules, with the badge area left empty. */
  path: string;
  /** The badge square and the mark inside it, in module units. */
  badge: { x: number; y: number; side: number };
  mark: { x: number; y: number; side: number };
  /** Modules covered by the badge as a share of all modules. */
  covered: number;
};

/** The three corner marks stay whole in every shape: a reader looks for them first. */
const inFinder = (r: number, c: number, n: number) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
const box = (x: number, y: number, side: number, r: number) => `M${x + r} ${y}h${side - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${side - 2 * r}a${r} ${r} 0 0 1 -${r} ${r}h-${side - 2 * r}a${r} ${r} 0 0 1 -${r} -${r}v-${side - 2 * r}a${r} ${r} 0 0 1 ${r} -${r}z`;
const finder = (x: number, y: number) => box(x, y, 7, 2) + box(x + 1, y + 1, 5, 1.3) + box(x + 2, y + 2, 3, 0.9);

/** The small squares a longer code has besides its corners, as [row, column] of their middle. They help a reader find the grid, so they stay whole too: drawn as dots only 64 % of test readings worked, whole all of them. */
export function helpers(n: number): [number, number][] {
  const v = (n - 17) / 4;
  if (v < 2) return [];
  const count = Math.floor(v / 7) + 2, step = n === 145 ? 26 : Math.ceil((n - 13) / (2 * count - 2)) * 2;
  const at = [6, ...Array.from({ length: count - 1 }, (_, i) => n - 7 - step * (count - 2 - i))];
  return at.flatMap((r) => at.map((c): [number, number] => [r, c])).filter(([r, c]) => !inFinder(r, c, n));
}
const helper = (x: number, y: number) => box(x, y, 5, 1.2) + box(x + 1, y + 1, 3, 0.7) + box(x + 2, y + 2, 1, 0.3);

/** The path must be filled with the even-odd rule, which makes the rings of the round corner marks. */
export function buildBrandedQr(value: string, margin = 2, shape: QrShape = 'SQUARE'): BrandedQr {
  const qr = QRCode.create(value, { errorCorrectionLevel: 'H' });
  const n = qr.modules.size;
  let side = Math.max(5, Math.round(n * BADGE_SHARE));
  if ((n - side) % 2 !== 0) side += 1; // centred on the module grid
  const start = (n - side) / 2;
  const end = start + side - 1;
  const inBadge = (r: number, c: number) => r >= start && r <= end && c >= start && c <= end;

  let path = '';
  if (shape !== 'SQUARE') {
    const whole = helpers(n).filter(([r, c]) => r + 2 < start || r - 2 > end || c + 2 < start || c - 2 > end); // the badge covers the others
    const inWhole = (r: number, c: number) => whole.some(([y, x]) => Math.abs(y - r) <= 2 && Math.abs(x - c) <= 2);
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      if (!qr.modules.get(r, c) || inBadge(r, c) || inFinder(r, c, n) || inWhole(r, c)) continue;
      path += shape === 'DOTS' ? `M${c + margin + 0.04} ${r + margin + 0.5}a.46 .46 0 1 0 .92 0a.46 .46 0 1 0 -.92 0z` : box(c + margin, r + margin, 1, 0.3);
    }
    for (const [r, c] of whole) path += helper(c - 2 + margin, r - 2 + margin);
    path += finder(margin, margin) + finder(n - 7 + margin, margin) + finder(margin, n - 7 + margin);
  } else for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (qr.modules.get(r, c) && !inBadge(r, c)) {
        const from = c;
        while (c < n && qr.modules.get(r, c) && !inBadge(r, c)) c++;
        path += `M${from + margin} ${r + margin}h${c - from}v1h-${c - from}z`;
      } else {
        c++;
      }
    }
  }
  const markSide = side * MARK_FILL;
  const markOff = start + (side - markSide) / 2;
  return {
    n,
    size: n + margin * 2,
    path,
    badge: { x: start + margin, y: start + margin, side },
    mark: { x: markOff + margin, y: markOff + margin, side: markSide },
    covered: (side * side) / (n * n),
  };
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/** The finished code as an SVG string (the logo is embedded, so it survives being saved or printed on its own). */
export function brandedQrSvg(value: string, { fg, bg = '#FFFFFF', margin = 2, look = PLAIN }: { fg?: string; bg?: string; margin?: number; look?: QrLook } = {}): string {
  const q = buildBrandedQr(value, margin, look.shape), mark = look.logo ?? BRAND_MARK_DATA_URI, ink = fg ?? look.colour;
  const b = q.badge;
  const m = q.mark;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${q.size} ${q.size}" shape-rendering="${look.shape === 'SQUARE' ? 'crispEdges' : 'geometricPrecision'}" role="img" aria-label="QR code">` +
    `<rect width="${q.size}" height="${q.size}" fill="${bg}"/>` +
    `<path d="${q.path}" fill="${ink}" fill-rule="evenodd"/>` +
    `<rect x="${round(b.x)}" y="${round(b.y)}" width="${b.side}" height="${b.side}" rx="${round(b.side * 0.22)}" fill="${bg}"/>` +
    `<image href="${mark}" xlink:href="${mark}" x="${round(m.x)}" y="${round(m.y)}" width="${round(m.side)}" height="${round(m.side)}" preserveAspectRatio="xMidYMid meet" shape-rendering="auto"/>` +
    `</svg>`
  );
}

const marks = new Map<string, Promise<HTMLImageElement>>();
function loadMark(src: string): Promise<HTMLImageElement> {
  let m = marks.get(src);
  if (!m) {
    m = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => { marks.delete(src); reject(new Error('The logo could not be loaded')); };
      img.src = src;
    });
    marks.set(src, m);
  }
  return m;
}

/** The finished code as a PNG data URL (browser only), `width` pixels wide. */
export async function brandedQrPngDataUrl(value: string, { width = 480, fg, bg = '#FFFFFF', margin = 2, look = PLAIN }: { width?: number; fg?: string; bg?: string; margin?: number; look?: QrLook } = {}): Promise<string> {
  const q = buildBrandedQr(value, margin, look.shape), ink = fg ?? look.colour;
  const scale = Math.max(1, Math.round(width / q.size));
  const px = q.size * scale;
  const canvas = document.createElement('canvas');
  canvas.width = px;
  const words = look.caption ? Math.round(px * 0.13) : 0;
  canvas.height = px + words;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, px, px + words);
  if (look.caption) {
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    const font = (size: number) => { ctx.font = `700 ${size}px "Pragati Narrow", "Arial Narrow", sans-serif`; };
    font(words * 0.62);
    const wide = ctx.measureText(look.caption).width;
    if (wide > px * 0.88) font((words * 0.62 * px * 0.88) / wide);
    ctx.fillText(look.caption, px / 2, px + words * 0.42);
  }
  ctx.scale(scale, scale);
  ctx.fillStyle = ink;
  ctx.fill(new Path2D(q.path), 'evenodd');
  const b = q.badge;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.side, b.side, b.side * 0.22);
  ctx.fill();
  const img = await loadMark(look.logo ?? BRAND_MARK_DATA_URI);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, q.mark.x, q.mark.y, q.mark.side, q.mark.side);
  return canvas.toDataURL('image/png');
}
