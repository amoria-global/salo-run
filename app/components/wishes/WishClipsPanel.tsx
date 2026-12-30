'use client';

import { useSay } from '@/lib/wishes/Say';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  anyRendering, downloadClip, loadClips, shuffleClips, sizeLabel, startClip,
  type Clip, type ClipFormat, type ClipsState, type Fetcher, type FormatState,
} from '@/lib/wishClips/api';

const FORMATS: Array<{ id: ClipFormat; label: string; hint: string }> = [
  { id: 'landscape', label: 'Landscape', hint: '16:9, for TV and computers' },
  { id: 'portrait', label: 'Portrait', hint: '9:16, for phones and Stories' },
];
const POLL_MS = 4000;

/**
 * Wish clips for the host: two 90 second slideshows of the event's card wishes, each a different random pick, each
 * downloadable in landscape and portrait. A format is made when asked for (it takes a few minutes) and the panel
 * keeps checking until it is ready. Same behavior and wording as the app.
 */
export function WishClipsPanel({ eventId, title, fetcher }: { eventId: string; title: string; fetcher: Fetcher }) {
  const say = useSay();
  const [state, setState] = useState<ClipsState | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => void (live.current = false);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const s = await loadClips(eventId, fetcher);
      if (!live.current) return;
      setState(s);
      setLoadFailed(false);
    } catch {
      if (live.current) setLoadFailed(true);
    }
  }, [eventId, fetcher]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const waiting = state ? anyRendering(state) : false;
  useEffect(() => {
    if (!waiting) return;
    const t = window.setInterval(() => void refresh(), POLL_MS);
    return () => window.clearInterval(t);
  }, [waiting, refresh]);

  const run = async (key: string, job: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try {
      await job();
    } catch (e) {
      if (live.current) setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      if (live.current) setBusy(null);
    }
  };

  const make = (clip: number, format: ClipFormat) =>
    run(`${clip}-${format}`, async () => {
      const s = await startClip(eventId, clip, format, fetcher);
      if (live.current) setState(s);
    });

  const save = (clip: number, format: ClipFormat) =>
    run(`${clip}-${format}`, async () => {
      const blob = await downloadClip(eventId, clip, format, fetcher);
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'event';
      a.href = href;
      a.download = `${slug}-${say('wish')}-clip-${clip}-${format}.mp4`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 10000);
    });

  const pickNew = () =>
    run('shuffle', async () => {
      const s = await shuffleClips(eventId, fetcher);
      if (live.current) setState(s);
    });

  const none = state !== null && state.cardWishes === 0;
  const anyMade = state?.clips.some((c) => c.created) ?? false;

  return (
    <section className="lv-panel" aria-labelledby="wc-title" style={{ display: 'grid', gap: 12 }}>
      <div>
        <h3 id="wc-title" style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>{say('Wish clips')}</h3>
        <p className="lv-sub" style={{ marginTop: 4 }}>
          {say('Two 90 second slideshows of your card wishes with music, each a different random pick. Download them in landscape or portrait.')}
        </p>
      </div>

      {state === null && !loadFailed ? <p className="lv-sub" role="status">Loading your clips...</p> : null}
      {loadFailed && state === null ? (
        <div>
          <p className="lv-err" role="alert">Could not load the clips.</p>
          <button type="button" className="lv-btn" onClick={() => void refresh()}>Try again</button>
        </div>
      ) : null}

      {state && !state.available ? <p className="lv-sub" role="status">{say('Wish clips are not available right now. Please try again later.')}</p> : null}
      {none && state?.available ? (
        <p className="lv-sub" role="status">{say('No card wishes yet. Clips use approved public card wishes, so approve a few and come back.')}</p>
      ) : null}

      {state && state.available && !none
        ? state.clips.map((c) => (
            <ClipCard key={c.clip} clip={c} secondsTotal={state.clipSeconds} busy={busy} onMake={make} onSave={save} />
          ))
        : null}

      {state && state.available && !none && anyMade ? (
        <button type="button" className="lv-btn" onClick={() => void pickNew()} disabled={busy !== null || waiting}>
          Pick new random cards
        </button>
      ) : null}
      {state && state.available && !none && state.cardWishes < 8 ? (
        <p className="lv-sub">With {state.cardWishes === 1 ? say('one card wish') : `${state.cardWishes} ${say('card wishes')}`}, the cards repeat and stay longer on screen. {say('More wishes make a richer clip.')}</p>
      ) : null}
      {error ? <p className="lv-err" role="alert">{say(error)}</p> : null}
    </section>
  );
}

function ClipCard({ clip, secondsTotal, busy, onMake, onSave }: {
  clip: Clip;
  secondsTotal: number;
  busy: string | null;
  onMake: (clip: number, format: ClipFormat) => void;
  onSave: (clip: number, format: ClipFormat) => void;
}) {
  return (
    <div style={{ border: '1px solid var(--lv-line)', borderRadius: 14, padding: 12, display: 'grid', gap: 8 }}>
      <div>
        <strong>Clip {clip.clip}</strong>
        <span className="lv-sub"> · {secondsTotal} seconds · {clip.cardsShown} {clip.cardsShown === 1 ? 'card' : 'cards'}</span>
      </div>
      {FORMATS.map((f) => (
        <FormatRow
          key={f.id}
          label={f.label}
          hint={f.hint}
          state={clip.formats[f.id]}
          working={busy === `${clip.clip}-${f.id}`}
          disabled={busy !== null}
          onMake={() => onMake(clip.clip, f.id)}
          onSave={() => onSave(clip.clip, f.id)}
        />
      ))}
    </div>
  );
}

function FormatRow({ label, hint, state, working, disabled, onMake, onSave }: {
  label: string;
  hint: string;
  state: FormatState;
  working: boolean;
  disabled: boolean;
  onMake: () => void;
  onSave: () => void;
}) {
  const ready = state.status === 'READY';
  const making = state.status === 'RENDERING';
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{label}</div>
        <div className="lv-sub">
          {making ? 'Creating, this takes a few minutes. You can leave this page open.' : state.status === 'FAILED' ? (state.error ?? 'It could not be created.') : ready ? `${hint} · ${sizeLabel(state.bytes)}` : hint}
        </div>
      </div>
      {ready ? (
        <button type="button" className="lv-btn lv-btn--primary" onClick={onSave} disabled={disabled} aria-label={`Download ${label.toLowerCase()} clip`}>
          {working ? 'Downloading...' : 'Download'}
        </button>
      ) : (
        <button type="button" className="lv-btn" onClick={onMake} disabled={disabled || making} aria-label={`${state.status === 'FAILED' ? 'Try again' : 'Create'} ${label.toLowerCase()} clip`}>
          {making ? 'Creating...' : state.status === 'FAILED' ? 'Try again' : 'Create'}
        </button>
      )}
    </div>
  );
}
