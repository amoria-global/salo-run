/**
 * The link to a live stream carries a signature that is new with every answer of the server, though the stream is the same one
 * (SignedPlaybackService in the backend). The page asks every fifteen seconds, took each new signature for another stream and connected
 * again, so everybody's picture broke off four times a minute. What counts is the stream inside the link.
 */
export function streamOf(link: string | null | undefined): { id: string; signed: boolean } | null {
  const part = /^https?:\/\/[^/]+\/([^/]+)\//.exec(link ?? '')?.[1];
  if (!part) return null;
  const bits = part.split('.');
  if (bits.length !== 3) return { id: part, signed: false };
  try {
    const sub = (JSON.parse(atob(bits[1].replace(/-/g, '+').replace(/_/g, '/'))) as { sub?: unknown }).sub;
    return typeof sub === 'string' && sub ? { id: sub, signed: true } : null;
  } catch { return null; }
}

/** The link to go on with: the one in use while it leads to the same stream, the new one for another stream or the first signed one. */
export function steadyLink(current: string | undefined, next: string | undefined): string | undefined {
  if (!next || !current) return next || current;
  if (next === current) return current;
  const a = streamOf(current), b = streamOf(next);
  return a && b && a.id === b.id && (a.signed || !b.signed) ? current : next;
}

/** For a new connection: the newest signature, as long as it is for the same stream. */
export function freshest(current: string, newest: string | undefined): string {
  return newest && streamOf(newest)?.id === streamOf(current)?.id && streamOf(newest)?.signed ? newest : current;
}
