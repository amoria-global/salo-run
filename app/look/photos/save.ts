/** Saving photos on the device, one after another so that a browser does not refuse them. Tells how many truly arrived. */
export const fileName = (album: string, n: number) => `${album.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_+|_+$/g, '') || 'Connekyt'}_${n}.jpg`;

async function one(url: string, name: string): Promise<void> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(String(res.status));
  const at = URL.createObjectURL(await res.blob()), a = document.createElement('a');
  a.href = at; a.download = name; document.body.append(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(at), 4000);
}

export async function savePhotos(list: { url: string; name: string }[], on: (done: number) => void, stop: () => boolean = () => false): Promise<{ saved: number; failed: { url: string; name: string }[] }> {
  let saved = 0; const failed: { url: string; name: string }[] = [];
  for (const [i, p] of list.entries()) {
    if (stop()) break;
    on(i + 1);
    try { await one(p.url, p.name); saved++; } catch { failed.push(p); }
    if (i < list.length - 1) await new Promise((r) => setTimeout(r, 300));
  }
  // A single photo that cannot be fetched is opened instead, so that it can still be kept by hand.
  if (list.length === 1 && failed.length) window.open(list[0].url, '_blank', 'noopener');
  return { saved, failed };
}
