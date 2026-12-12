'use client';

import { useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { dashboardAuthFetch } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';
import { albumShareUrl } from '@/lib/albums/albumShare';

export type FreeAccessAlbum = {
  id: string;
  isFreeAlbum?: boolean;
  freeAccessMode?: 'PRIVATE' | 'PUBLIC';
  accessCode?: string | null;
  recipientEmail?: string | null;
};

export type FreeAccessChange = { freeAccessMode: 'PRIVATE' | 'PUBLIC'; accessCode: string; recipientEmail: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Switch a free album between private (access code, optionally emailed to one person) and public (anyone with the
 * link). The switch replaces the code or link, so the previous one stops working at once; this says so before it asks.
 * The mobile app has the same control on the album page.
 */
export function FreeAlbumAccessPanel({ album, onChanged }: { album: FreeAccessAlbum; onChanged: (c: FreeAccessChange) => void }) {
  const { colors } = useTheme();
  const isPublic = album.freeAccessMode === 'PUBLIC';
  const [email, setEmail] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const target: 'PRIVATE' | 'PUBLIC' = isPublic ? 'PRIVATE' : 'PUBLIC';
  const emailBad = target === 'PRIVATE' && email.trim() !== '' && !EMAIL_RE.test(email.trim());
  const link = albumShareUrl({ isFreeAlbum: true, accessCode: album.accessCode });

  const apply = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/photographer/albums/free/${album.id}/access`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessMode: target, recipientEmail: target === 'PRIVATE' ? email.trim() : '' }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || body?.action !== 1) {
        setMsg({ ok: false, text: body?.message || 'Could not change the album access. Please try again.' });
        return;
      }
      const d = body.data || {};
      onChanged({ freeAccessMode: target, accessCode: d.accessCode || '', recipientEmail: d.recipientEmail || '' });
      setConfirming(false);
      setEmail('');
      setMsg({ ok: true, text: target === 'PUBLIC' ? 'This album is now public. Share the new link.' : 'This album is now private. Share the new access code.' });
    } catch {
      setMsg({ ok: false, text: 'Network error. Check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  };

  const btn = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, padding: '0 0.9rem',
    borderRadius: 10, fontSize: '0.82rem', fontWeight: 700, cursor: busy ? 'default' : 'pointer',
    border: `1px solid ${colors.borderPrimary}`, background: colors.bgCard, color: colors.textPrimary,
  } as const;

  return (
    <section aria-label="Album access" style={{ border: `1px solid ${colors.borderPrimary}`, borderRadius: 14, padding: '0.9rem', marginBottom: '1rem', background: colors.bgTertiary }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: colors.textTertiary }}>Who can open this album</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: colors.textPrimary }}>
            {isPublic ? 'Public: anyone with the link' : album.recipientEmail ? `Private: ${album.recipientEmail} only` : 'Private: viewers need the access code'}
          </div>
        </div>
        {!confirming && (
          <button type="button" style={btn} onClick={() => { setConfirming(true); setMsg(null); }} data-testid="free-access-switch">
            {isPublic ? 'Make private' : 'Make public'}
          </button>
        )}
      </div>

      {!isPublic && album.accessCode && (
        <div style={{ marginTop: '0.6rem', fontSize: '0.8rem', color: colors.textSecondary }}>
          Access code: <strong style={{ color: colors.textPrimary, letterSpacing: '0.2em', fontFamily: 'monospace' }}>{album.accessCode}</strong>
        </div>
      )}
      {isPublic && link && (
        <div style={{ marginTop: '0.6rem', fontSize: '0.78rem', color: colors.textPrimary, wordBreak: 'break-all' }}>{link}</div>
      )}

      {confirming && (
        <div style={{ marginTop: '0.75rem' }} role="group" aria-label={target === 'PUBLIC' ? 'Make this album public' : 'Make this album private'}>
          <p style={{ fontSize: '0.82rem', color: colors.textSecondary, lineHeight: 1.5, margin: '0 0 0.6rem' }}>
            {target === 'PUBLIC'
              ? 'Anyone with the new link will be able to view and download every photo, with no code or email. The current access code and any emailed invitation stop working, and the download limit and extra photo price are removed.'
              : 'The public link stops working right away, and a new 6-digit access code is created. Viewers will need that code. You can also send it to one person by email.'}
          </p>
          {target === 'PRIVATE' && (
            <div style={{ marginBottom: '0.6rem' }}>
              <label htmlFor="free-access-email" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: colors.textPrimary, marginBottom: 4 }}>Send to one person by email (optional)</label>
              <input
                id="free-access-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@example.com"
                style={{ width: '100%', padding: '0.55rem 0.7rem', fontSize: '0.85rem', borderRadius: 8, border: `1px solid ${emailBad ? '#ef4444' : colors.borderPrimary}`, background: colors.bgCard, color: colors.textPrimary }}
              />
              {emailBad && <div style={{ fontSize: '0.7rem', color: '#ef4444', marginTop: 4 }}>Please enter a valid email address</div>}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" style={btn} onClick={() => { setConfirming(false); setEmail(''); }} disabled={busy}>Cancel</button>
            <button
              type="button"
              style={{ ...btn, background: 'linear-gradient(135deg, #083A85 0%, #F20C8F 130%)', color: '#fff', border: 'none', opacity: busy || emailBad ? 0.6 : 1 }}
              onClick={apply}
              disabled={busy || emailBad}
              data-testid="free-access-confirm"
            >
              {busy ? 'Saving...' : target === 'PUBLIC' ? 'Make public' : 'Make private'}
            </button>
          </div>
        </div>
      )}
      {msg && <div role="status" style={{ marginTop: '0.6rem', fontSize: '0.8rem', color: msg.ok ? 'var(--g-success, #10B981)' : '#ef4444' }}>{msg.text}</div>}
    </section>
  );
}
