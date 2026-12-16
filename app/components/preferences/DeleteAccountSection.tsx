'use client';

/**
 * Delete account, in Preferences > Security for clients, photographers and coordinators (ACC-05, the web twin of the
 * mobile delete screen). Deletion is refused while money, a booking, a bill or a stream is still in flight (ACC-04), so the
 * section asks the server first and lists what is in the way, with a link to the page that fixes each one. The button stays
 * off until the list is empty and DELETE is typed; if something changed meanwhile the server's refusal fills the same list.
 * On success the session ends and the person lands on the sign-in page.
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ChevronRight, Trash2 } from 'lucide-react';
import { useLanguage } from '@/app/context/LanguageContext';
import { dashboardAuthFetch, useDashboardAuth } from '@/app/providers/AuthProvider';
import { getApiUrl } from '@/lib/api';
import {
  AREA_LABEL,
  areaHref,
  blockersFromRefusal,
  parseBlockers,
  type DeletionBlocker,
  type DeletionRole,
} from '@/lib/accountDeletion';

const CONFIRM_WORD = 'DELETE';

export default function DeleteAccountSection({ role }: { role: DeletionRole }) {
  const { t } = useLanguage();
  const { logout } = useDashboardAuth();
  const [blockers, setBlockers] = useState<DeletionBlocker[]>([]);
  const [checked, setChecked] = useState(false);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = useCallback(async () => {
    try {
      const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/customer/profile/deletion-check`);
      const body = await res.json();
      setBlockers(body?.action === 1 ? parseBlockers(body.data?.blockers) : []);
    } catch {
      // Unknown is not "nothing in the way": the delete itself is still checked by the server.
      setBlockers([]);
    } finally {
      setChecked(true);
    }
  }, []);
  useEffect(() => { void check(); }, [check]);

  const canDelete = checked && blockers.length === 0 && confirm.trim().toUpperCase() === CONFIRM_WORD && !busy;

  const onDelete = async () => {
    if (!canDelete) return;
    setBusy(true);
    setError(null);
    try {
      const res = await dashboardAuthFetch(`${getApiUrl()}/api/remote/customer/profile`, { method: 'DELETE' });
      const body = await res.json().catch(() => null);
      const refused = blockersFromRefusal(body);
      if (refused) {
        setBlockers(refused);
      } else if (res.ok && body?.action === 1) {
        await logout();
        return;
      } else {
        setError(typeof body?.message === 'string' && body.message ? body.message : t('We could not delete your account. Please try again.'));
      }
    } catch {
      setError(t('We could not delete your account. Please try again.'));
    }
    setBusy(false);
  };

  return (
    <div className="gpr-delete">
      <p className="gpr-note">
        <strong>{t('What happens')}</strong>
        <span>{t('Your name, contact details, photos and profile are removed and you are signed out everywhere. Payment records stay as the law requires. This cannot be undone.')}</span>
      </p>

      {blockers.length > 0 && (
        <div className="gpr-note" role="alert">
          <strong><AlertTriangle size={15} aria-hidden /> {t('Finish these first')}</strong>
          <ul className="gpr-delete-list">
            {blockers.map((b) => (
              <li key={b.code}>
                <span>{b.message}</span>
                <Link href={areaHref(role, b.area)} className="g-btn g-btn-ghost">
                  {t(AREA_LABEL[b.area])} <ChevronRight size={14} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
          <p>{t('You can delete your account once these are done. Come back to this page when they are.')}</p>
        </div>
      )}

      <label className="gpr-delete-label">
        {t('Type')} <strong>{CONFIRM_WORD}</strong> {t('to confirm')}
        <input
          type="text"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder={CONFIRM_WORD}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
        />
      </label>
      {error && <p className="gpr-delete-error" role="alert">{error}</p>}
      <button type="button" className="g-btn gp-btn-danger" disabled={!canDelete} onClick={onDelete}>
        <Trash2 size={16} aria-hidden /> {busy ? t('Please wait…') : t('Permanently delete my account')}
      </button>
    </div>
  );
}
