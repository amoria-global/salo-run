/**
 * Wish clips API (host only): two 90 second slideshows of an event's card wishes, each in landscape and portrait.
 * GET /photographer/events/{id}/wish-clips, POST .../{1|2}/{landscape|portrait} to make one, POST .../shuffle for new
 * random cards, GET .../{1|2}/{format}/download for the MP4. Every call checks `action`.
 */
export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;
export type ClipFormat = 'landscape' | 'portrait';
export type FormatStatus = 'NONE' | 'RENDERING' | 'READY' | 'FAILED';

export interface FormatState {
  status: FormatStatus;
  bytes?: number;
  error?: string;
}

export interface Clip {
  clip: 1 | 2;
  created: boolean;
  cardsShown: number;
  secondsPerCard?: number;
  formats: Record<ClipFormat, FormatState>;
}

export interface ClipsState {
  available: boolean;
  cardWishes: number;
  clipSeconds: number;
  clips: Clip[];
}

type Raw = Record<string, unknown>;

const base = (): string => ((process.env.NEXT_PUBLIC_API_URL as string) || '').replace(/\/+$/, '');
const url = (eventId: string, tail = ''): string => `${base()}/api/remote/photographer/events/${encodeURIComponent(eventId)}/wish-clips${tail}`;

async function envelope(res: Response, fallback: string): Promise<Raw> {
  const body = (await res.json().catch(() => ({}))) as Raw;
  if (!res.ok || body.action === 0) throw new Error(typeof body.message === 'string' && body.message ? body.message : fallback);
  return body;
}

function mapFormat(r: unknown): FormatState {
  const o = (r ?? {}) as Raw;
  const s = String(o.status ?? 'NONE');
  const status: FormatStatus = s === 'RENDERING' || s === 'READY' || s === 'FAILED' ? s : 'NONE';
  return {
    status,
    bytes: typeof o.bytes === 'number' ? o.bytes : undefined,
    error: typeof o.error === 'string' ? o.error : undefined,
  };
}

export function mapClips(data: unknown): ClipsState {
  const d = (data ?? {}) as Raw;
  const list = Array.isArray(d.clips) ? (d.clips as Raw[]) : [];
  const clips: Clip[] = [1, 2].map((no) => {
    const c = list.find((x) => Number(x.clip) === no) ?? {};
    const f = (c.formats ?? {}) as Raw;
    return {
      clip: no as 1 | 2,
      created: c.created === true,
      cardsShown: Number(c.cardsShown) || 0,
      secondsPerCard: typeof c.secondsPerCard === 'number' ? c.secondsPerCard : undefined,
      formats: { landscape: mapFormat(f.landscape), portrait: mapFormat(f.portrait) },
    };
  });
  return { available: d.available !== false, cardWishes: Number(d.cardWishes) || 0, clipSeconds: Number(d.clipSeconds) || 90, clips };
}

export async function loadClips(eventId: string, f: Fetcher): Promise<ClipsState> {
  return mapClips((await envelope(await f(url(eventId)), 'Could not load the wish clips.')).data);
}

export async function startClip(eventId: string, clip: number, format: ClipFormat, f: Fetcher): Promise<ClipsState> {
  const res = await f(url(eventId, `/${clip}/${format}`), { method: 'POST' });
  return mapClips((await envelope(res, 'Could not start this clip.')).data);
}

export async function shuffleClips(eventId: string, f: Fetcher): Promise<ClipsState> {
  const res = await f(url(eventId, '/shuffle'), { method: 'POST' });
  return mapClips((await envelope(res, 'Could not pick new cards.')).data);
}

/** The MP4 as a blob, from the signed-in fetcher (the download needs the sign-in header). */
export async function downloadClip(eventId: string, clip: number, format: ClipFormat, f: Fetcher): Promise<Blob> {
  const res = await f(url(eventId, `/${clip}/${format}/download`));
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as Raw;
    throw new Error(typeof body.message === 'string' && body.message ? body.message : 'Could not download this clip.');
  }
  return res.blob();
}

/** "7.1 MB" for a file size. */
export function sizeLabel(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** True while any format is being made, so the panel keeps asking. */
export function anyRendering(s: ClipsState): boolean {
  return s.clips.some((c) => c.formats.landscape.status === 'RENDERING' || c.formats.portrait.status === 'RENDERING');
}
