'use client';

import { useState } from 'react';
import type { Wish } from '@/lib/live/types';
import { Icon } from './icons';

/** Download, beside Watch. It says so while the file is on its way, and keeps the reason in sight when it did not work. */
export function SaveVideo({ wish, onSave }: { wish: Wish; onSave: (w: Wish) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      await onSave(wish);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The video could not be downloaded. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className="lv-btn" onClick={() => void save()} disabled={busy} aria-label={`Download the video from ${wish.authorName}`}>
        <Icon name="download" size={16} /> {busy ? 'Downloading...' : 'Download'}
      </button>
      {error ? <p className="lv-err" role="alert" style={{ flexBasis: '100%', margin: 0 }}>{error}</p> : null}
    </>
  );
}
