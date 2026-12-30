'use client';

/**
 * The host's "Event wishes" page: every wish viewers sent for an event, upcoming or live, with Approve and Hide, the
 * Wish invites switch and the link and QR to collect more. It works without a stream, so a host who has not gone live
 * (or a client whose photographer streams) can still read and moderate wishes. Opened from event cards through
 * openHostWishes(); mounted once in the root layout.
 */
import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { dashboardAuthFetch } from '../../providers/AuthProvider';
import { useTheme } from '../../context/ThemeContext';
import { HostWishInvitesRow } from '../wishes/HostWishInvitesRow';
import { WishClipsPanel } from '../wishes/WishClipsPanel';
import { ChatVideoList, EventHeader, InviteOthers, LiveSectionsStyles, ModerationQueue, WishVideoDialog, useHostChatVideos, useHostWishes } from './index';
import { closeHostWishes, getHostWishes, subscribeHostWishes, type HostWishesTarget } from './hostWishesStore';
import { wishLink } from '@/lib/live/qr';
import { Naming, useSay } from '@/lib/wishes/Say';
import { saveVideo } from '@/lib/wishes/saveVideo';
import type { Wish } from '@/lib/live/types';

function HostWishesPage({ target, theme }: { target: HostWishesTarget; theme: 'light' | 'dark' }) {
  const say = useSay();
  const { eventId, title } = target;
  const fetcher = dashboardAuthFetch as (url: string, init?: RequestInit) => Promise<Response>;
  const hostWishes = useHostWishes(eventId, fetcher);
  const chatVideos = useHostChatVideos(eventId, fetcher);
  const [playing, setPlaying] = useState<Wish | null>(null);
  const [error, setError] = useState<string | null>(null);
  const waiting = useMemo(() => hostWishes.wishes.filter((w) => w.visibility === 'public' && w.status === 'pending').length, [hostWishes.wishes]);
  const decide = (run: () => Promise<void>) => {
    setError(null);
    run().catch((e: unknown) => setError(e instanceof Error ? e.message : say('Could not update this wish.')));
  };
  const share = async () => {
    const url = wishLink(eventId);
    try {
      if (navigator.share) await navigator.share({ title, url });
      else await navigator.clipboard.writeText(url);
    } catch {
      /* dismissed */
    }
  };
  return (
    <div className="lv lv-page" data-theme={theme} style={{ position: 'fixed', inset: 0, overflow: 'auto', zIndex: 1200, background: 'var(--lv-bg)' }} role="dialog" aria-label={`${say('Wishes')}: ${title}`}>
      <LiveSectionsStyles />
      <EventHeader title={title} onBack={closeHostWishes} onShare={share} />
      <div className="lv-grid">
        <div className="lv-left">
          <div className="lv-panel">
            <ModerationQueue
              state={hostWishes.state}
              wishes={hostWishes.wishes}
              busyId={hostWishes.busyId}
              onApprove={(w) => decide(() => hostWishes.approve(w))}
              onHide={(w) => decide(() => hostWishes.hide(w))}
              onRetry={hostWishes.reload}
              onPlay={setPlaying}
              onSave={(w) => saveVideo(eventId, w, fetcher)}
            />
            <ChatVideoList state={chatVideos.state} videos={chatVideos.videos} onRetry={chatVideos.reload} onPlay={setPlaying} onSave={(w) => saveVideo(eventId, w, fetcher)} />
            {error ? <p className="lv-err" role="alert">{say(error)}</p> : null}
            {waiting === 0 && hostWishes.state === 'ready' && hostWishes.wishes.length === 0 ? (
              <p className="lv-sub" style={{ marginTop: 8 }}>{say('No wishes yet. Share the wish link so guests can send theirs.')}</p>
            ) : null}
          </div>
        </div>
        <aside className="lv-side" aria-label="Invitations">
          <HostWishInvitesRow eventId={eventId} fetcher={fetcher} />
          <InviteOthers eventId={eventId} title={title} prominent />
          <WishClipsPanel eventId={eventId} title={title} fetcher={fetcher} />
        </aside>
      </div>
      <WishVideoDialog wish={playing} onClose={() => setPlaying(null)} />
    </div>
  );
}

export default function HostWishesHost() {
  const target = useSyncExternalStore(subscribeHostWishes, getHostWishes, () => null);
  const { actualTheme } = useTheme();
  if (!target) return null;
  return <Naming event={target}><HostWishesPage key={target.eventId} target={target} theme={actualTheme === 'dark' ? 'dark' : 'light'} /></Naming>;
}
