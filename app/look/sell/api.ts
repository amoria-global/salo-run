/** The server's calls for albums that are sold by the piece: the same ones as the older tab. HTTP 200 with action 0 is a refusal. */
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';

export type SellAlbum = {
  id: string; title: string; description?: string; coverImage?: string; imageCount?: number; images?: { id: string; fileUrl: string }[]; pricePerImage?: number; currencyAbbreviation?: string;
  contentCategory?: string; contentCategoryLabel?: string; contentApprovalStatus?: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'; contentApprovalComment?: string; isPublished?: boolean; shareSlug?: string;
};
export type Kind = { name: string; label: string };
export type Money = { id?: string; code: string; name?: string };

export async function call(path: string, init?: RequestInit): Promise<{ data?: unknown }> {
  const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/photographer/${path}`, init), body = await res.json().catch(() => ({}));
  if (!res.ok || body?.action === 0) throw new Error(body?.message || '');
  return body;
}
export const sendAlbum = (id: string) => call(`albums/content/${id}/submit`, { method: 'POST' });

export async function listSell(): Promise<{ albums: SellAlbum[]; kinds: Kind[] }> {
  const [a, k] = await Promise.all([call('albums'), call('albums/content/categories').catch(() => ({ data: null }))]);
  const rows = (Array.isArray(a.data) ? a.data : (a.data as { albums?: SellAlbum[] } | null)?.albums ?? []) as SellAlbum[];
  // Only albums sold by the piece carry this answer; the others live under "Albums".
  return { albums: rows.filter((x) => !!x.contentApprovalStatus), kinds: (k.data as { categories?: Kind[] } | null)?.categories ?? [] };
}
