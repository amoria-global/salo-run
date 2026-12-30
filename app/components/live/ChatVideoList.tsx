'use client';

import { formatClock } from '@/lib/live/composer';
import type { FeedState, Wish } from '@/lib/live/types';
import { Icon } from './icons';
import { SaveVideo } from './SaveVideo';

/**
 * Host: the video messages viewers sent in the live chat, newest first, each with whether the sender agreed it may appear
 * on the host's social media pages (the same line the wish queue shows). Read only: a chat video has no approve or hide.
 */
export function ChatVideoList({ state, videos, onRetry, onPlay, onSave }: { state: FeedState; videos: Wish[]; onRetry: () => void; onPlay: (w: Wish) => void; onSave?: (w: Wish) => Promise<void> }) {
  const agreed = videos.filter((v) => v.consentAt).length;
  return (
    <section className="lv-card" aria-label="Live chat videos">
      <div>
        <h3>Live chat videos</h3>
        <p className="lv-sub">
          {state === 'ready' && videos.length > 0
            ? `${agreed} of ${videos.length} agreed to social media use`
            : 'Video messages viewers sent in the chat, and who agreed to social media use'}
        </p>
      </div>
      {state === 'loading' ? (
        <div role="status" aria-label="Loading video messages" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[0, 1].map((i) => (
            <div key={i} className="lv-skel" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <i style={{ width: '40%', height: 12 }} />
              <i style={{ width: '90%', height: 12 }} />
            </div>
          ))}
        </div>
      ) : state === 'error' ? (
        <div className="lv-state" role="alert">
          <Icon name="cloudOff" size={22} />
          Could not load the video messages.
          <button type="button" className="lv-btn" onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : videos.length === 0 ? (
        <div className="lv-state">
          <Icon name="play" size={22} />
          No video messages in the chat yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {videos.map((v) => (
            <div className="lv-mod" key={v.id}>
              <div className="lv-mod-top">
                <span className="lv-wish-name">{v.authorName}</span>
                <span className="lv-status">{v.durationSeconds ? formatClock(v.durationSeconds) : 'Video'}</span>
              </div>
              <p className="lv-sub" data-testid="consent-state" style={{ margin: '2px 0 8px' }}>
                {v.consentAt
                  ? 'Sender agreed it may be shared on your social media pages.'
                  : 'No agreement recorded for social media use. Ask the sender before you share it.'}
              </p>
              <div className="lv-btn-row">
                <button type="button" className="lv-btn" onClick={() => onPlay(v)}>
                  <Icon name="play" size={16} /> Watch
                </button>
                {onSave ? <SaveVideo wish={v} onSave={onSave} /> : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
