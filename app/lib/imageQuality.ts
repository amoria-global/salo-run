/**
 * On-device quality check for photos, run BEFORE anything is uploaded. It mirrors the server's
 * ImageQualityService (backend) so a photo that the server would refuse is stopped here, with the
 * same wording, and nothing is sent. The server still checks as a backstop.
 *
 * Megapixels (width x height), not fixed sides, so a portrait photo is not wrongly refused.
 * Files this browser cannot decode (HEIC, corrupt) and non-images pass: the server decides those.
 */
export type QualityPolicy = 'delivery' | 'cover' | 'profile';

export const MIN_MEGAPIXELS: Record<QualityPolicy, number> = { delivery: 2, cover: 0.5, profile: 0.1 };
const EXAMPLE: Record<QualityPolicy, string> = { delivery: '1920x1080 (Full HD)', cover: '1280x400 banner', profile: '320x320' };

export type Rejected = { name: string; width: number; height: number };

export const isBelowFloor = (width: number, height: number, policy: QualityPolicy) =>
  (width * height) / 1_000_000 + 1e-9 < MIN_MEGAPIXELS[policy];

const floorLabel = (policy: QualityPolicy) => {
  const mp = MIN_MEGAPIXELS[policy];
  return `${Number.isInteger(mp) ? mp : mp} MP (about ${EXAMPLE[policy]})`;
};

export function qualityMessage(rejected: Rejected[], policy: QualityPolicy): string {
  const list = rejected.map(r => `${r.name} (${r.width}x${r.height})`).join(', ');
  const n = rejected.length;
  return `${n} photo${n === 1 ? '' : 's'} not added, resolution too low: ${list}. Every photo must be at least ${floorLabel(policy)}. Use the full-resolution original.`;
}

/** {width, height} of an image file, or null when it is not an image or cannot be decoded here. */
export async function measureImage(file: File): Promise<{ width: number; height: number } | null> {
  if (!file.type.startsWith('image/')) return null;
  try {
    if (typeof createImageBitmap === 'function') {
      const bmp = await createImageBitmap(file);
      const out = { width: bmp.width, height: bmp.height };
      bmp.close?.();
      return out.width > 0 && out.height > 0 ? out : null;
    }
  } catch { /* fall through to <img> */ }
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const giveUp = window.setTimeout(() => { URL.revokeObjectURL(url); resolve(null); }, 10000);
    img.onload = () => { window.clearTimeout(giveUp); URL.revokeObjectURL(url); resolve(img.naturalWidth > 0 ? { width: img.naturalWidth, height: img.naturalHeight } : null); };
    img.onerror = () => { window.clearTimeout(giveUp); URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}

export async function screenImages(files: File[], policy: QualityPolicy): Promise<{ ok: File[]; rejected: Rejected[]; message: string | null }> {
  const ok: File[] = [];
  const rejected: Rejected[] = [];
  for (const f of files) {
    const d = await measureImage(f);
    if (d && isBelowFloor(d.width, d.height, policy)) rejected.push({ name: f.name, width: d.width, height: d.height });
    else ok.push(f);
  }
  return { ok, rejected, message: rejected.length ? qualityMessage(rejected, policy) : null };
}

/** A small self-contained notice, so any page can show the result without its own state. */
export function showUploadNotice(message: string) {
  if (typeof document === 'undefined') return;
  document.getElementById('ck-upload-notice')?.remove();
  const el = document.createElement('div');
  el.id = 'ck-upload-notice';
  el.setAttribute('role', 'alert');
  el.textContent = message;
  Object.assign(el.style, {
    position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)', zIndex: '2147483000',
    maxWidth: 'min(560px, calc(100vw - 32px))', padding: '12px 16px', borderRadius: '12px', background: '#7f1d1d',
    color: '#fff', font: '600 13.5px/1.45 system-ui, sans-serif', boxShadow: '0 10px 30px rgba(0,0,0,0.3)', cursor: 'pointer',
  } as CSSStyleDeclaration);
  el.onclick = () => el.remove();
  document.body.appendChild(el);
  window.setTimeout(() => el.remove(), 9000);
}

type FileChange = { target: HTMLInputElement };

/**
 * Wrap a file input's onChange so the picked photos are checked first. Photos that pass go to the
 * original handler (which sees a normal change event); photos that fail are listed in a notice and
 * never reach it. If every photo fails the handler is not called at all.
 */
export function guardImageInput<E extends FileChange>(handler: (e: E) => void, policy: QualityPolicy) {
  return async (e: E) => {
    const input = e.target;
    const files = Array.from(input.files ?? []);
    if (files.length === 0) return handler(e);
    const { ok, message } = await screenImages(files, policy);
    if (message) showUploadNotice(message);
    if (ok.length === files.length) return handler(e);
    if (ok.length === 0) { input.value = ''; return; }
    const dt = new DataTransfer();
    ok.forEach(f => dt.items.add(f));
    handler({ ...e, target: { files: dt.files, value: '' } } as unknown as E);
    input.value = '';
  };
}

/** For drag and drop, which has no input event to wrap: the files that pass, with the notice shown for the rest. */
export async function screenFiles(files: FileList | File[] | null, policy: QualityPolicy): Promise<File[]> {
  const list = Array.from(files ?? []);
  if (list.length === 0) return [];
  const { ok, message } = await screenImages(list, policy);
  if (message) showUploadNotice(message);
  return ok;
}
