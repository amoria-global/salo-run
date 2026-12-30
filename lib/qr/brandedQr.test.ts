import { describe, expect, it, vi } from 'vitest';
import QRCode from 'qrcode';
import sharp from 'sharp';
import jsQR from 'jsqr';
import { BADGE_SHARE, buildBrandedQr, brandedQrSvg, helpers, PLAIN } from './brandedQr';
import { lookOf, readLook } from './look';

const payloads = [
  'https://connekyt.com/get-app',
  'https://connekyt.com/user/events/view-event?id=8bcd3a91-89da-424e-beb6-a6761c308c0a&src=qr',
  'https://connekyt.com/wish/8bcd3a91-89da-424e-beb6-a6761c308c0a?from=Grace',
  `https://connekyt.com/wish/8bcd3a91-89da-424e-beb6-a6761c308c0a?from=Jean-Luc%20Mukamana-Uwase&x=${'y'.repeat(80)}`,
  'otpauth://totp/Connekyt:user@example.com?secret=JBSWY3DPEHPK3PXP&issuer=Connekyt',
];

describe('branded QR keeps its function', () => {
  it('uses error correction H and covers under 6% of the modules with the logo badge', () => {
    for (const p of payloads) {
      const q = buildBrandedQr(p);
      expect(q.covered).toBeLessThan(0.06);
      expect(q.badge.side / q.n).toBeGreaterThan(BADGE_SHARE - 0.06);
      expect(q.badge.side / q.n).toBeLessThan(0.3);
    }
  });

  it('leaves every module outside the badge exactly as the plain code has it, so the finder patterns and timing lines are whole', () => {
    const p = payloads[1];
    const plain = QRCode.create(p, { errorCorrectionLevel: 'H' }).modules;
    const q = buildBrandedQr(p, 0);
    const drawn = new Set<string>();
    for (const m of q.path.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) for (let i = 0; i < +m[3]; i++) drawn.add(`${+m[2]},${+m[1] + i}`);
    const lo = q.badge.x;
    const hi = lo + q.badge.side - 1;
    for (let r = 0; r < plain.size; r++) {
      for (let c = 0; c < plain.size; c++) {
        const inside = r >= lo && r <= hi && c >= lo && c <= hi;
        expect(drawn.has(`${r},${c}`)).toBe(inside ? false : !!plain.get(r, c));
      }
    }
  });

  it('embeds the logo in the SVG, so a saved or printed code carries it', () => {
    const svg = brandedQrSvg(payloads[0]);
    expect(svg).toContain('<image');
    expect(svg).toContain('data:image/jpeg;base64,');
    expect(svg).toContain('viewBox=');
  });

  for (const p of payloads) {
    for (const px of [220, 480, 900]) {
      it(`a real decoder reads it back: ${p.length} characters at ${px}px`, async () => {
        const { data, info } = await sharp(Buffer.from(brandedQrSvg(p)), { density: 300 }).resize(px, px).flatten({ background: '#ffffff' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(p);
      });
    }
  }

  // A host's look changes the drawing, never whether it can be read.
  const logo = `data:image/svg+xml;base64,${Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#c00"/></svg>').toString('base64')}`;
  for (const shape of ['SOFT', 'DOTS'] as const) for (const colour of ['#C4066F', '#0B5D3B', '#767676']) {
    it(`a real decoder reads the look ${shape} ${colour}`, async () => {
      for (const px of [240, 480]) {
        const svg = brandedQrSvg(payloads[1], { look: { ...PLAIN, custom: true, logo, colour, shape } });
        const { data, info } = await sharp(Buffer.from(svg), { density: 300 }).resize(px, px).flatten({ background: '#ffffff' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data).toBe(payloads[1]);
      }
    });
  }

  // Found on 2026-12-30 with a real host's design: the event page's code in dots was read in 64 % of the looks, because the small helper squares were dots too.
  it('reads dots at every size, sharp and out of focus', async () => {
    for (const p of [payloads[1], payloads[2]]) for (const px of [240, 320, 400, 560, 720, 900]) for (const blur of [0, 1]) {
      const small = await sharp(Buffer.from(brandedQrSvg(p, { look: { ...PLAIN, custom: true, shape: 'DOTS' } })), { density: 300 }).resize(px, px).flatten({ background: '#ffffff' }).png().toBuffer();
      const { data, info } = await (blur ? sharp(small).blur(blur) : sharp(small)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      expect(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data, `${px} px, blur ${blur}`).toBe(p);
    }
  }, 60_000);
  it('knows where the helper squares are', () => {
    expect(helpers(21)).toEqual([]);
    expect(helpers(25)).toEqual([[18, 18]]);
    expect(helpers(53)).toEqual([[6, 26], [26, 6], [26, 26], [26, 46], [46, 26], [46, 46]]);
  });
});

describe('the look the server gives', () => {
  it('takes a good one and falls back to ours for everything that is not one', () => {
    expect(readLook({ custom: true, forAll: true, logo: 'data:image/png;base64,AAAA', colour: '#7a1a63', shape: 'DOTS', caption: ' Aline & Eric ' })).toEqual({ custom: true, forAll: true, logo: 'data:image/png;base64,AAAA', colour: '#7a1a63', shape: 'DOTS', caption: 'Aline & Eric' });
    expect(readLook({ logo: 'https://other.site/x.png', colour: 'red', shape: 'STAR' })).toEqual(PLAIN);
    expect(readLook(null)).toEqual(PLAIN);
  });
  it('is asked for once, and a server that does not answer means our look', async () => {
    const ok = vi.fn(async () => ({ json: async () => ({ action: 1, data: { custom: true, colour: '#0B5D3B', shape: 'SOFT' } }) })) as unknown as typeof fetch;
    expect((await lookOf('e1', 'https://b/', ok)).colour).toBe('#0B5D3B'); await lookOf('e1', 'https://b/', ok); expect(ok).toHaveBeenCalledTimes(1);
    expect(await lookOf('e2', 'https://b', (async () => { throw new Error('offline'); }) as unknown as typeof fetch)).toEqual(PLAIN);
  });
});
