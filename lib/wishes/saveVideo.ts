/** Keeps the file of a video a guest sent, for the host of the event. The server names it after the sender, and nobody else gets it. */
type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

const base = (): string => ((process.env.NEXT_PUBLIC_API_URL as string) || '').replace(/\/+$/, '');

export async function saveVideo(eventId: string, w: { id: string; authorName: string }, f: Fetcher): Promise<void> {
  const res = await f(`${base()}/api/remote/photographer/events/${encodeURIComponent(eventId)}/videos/${encodeURIComponent(w.id)}/download`);
  if (!res.ok) {
    const said = ((await res.json().catch(() => ({}))) as { message?: unknown }).message;
    throw new Error(typeof said === 'string' && said ? said : 'The video could not be downloaded. Please try again.');
  }
  const blob = await res.blob(), href = URL.createObjectURL(blob), a = document.createElement('a');
  const who = w.authorName.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'video';
  a.href = href;
  a.download = `${who}.${/webm/.test(blob.type) ? 'webm' : /quicktime/.test(blob.type) ? 'mov' : 'mp4'}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}
