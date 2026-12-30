'use client';
/** Streams that are over: the last one large, as on a screen, the others beside it. What people wrote and filmed opens on its own. */
import { useEffect } from 'react';
import type { ClientStreamsController, CompletedStream, ViewerVideo } from '@/app/components/streams/useClientStreams';
import { fmtDay } from '@/app/components/glass/format';
import { useLanguage } from '@/app/context/LanguageContext';
import Dialog from '../Dialog';
import { Choice, Dots, Find, Nothing, Sure, Top } from '../kit';
import { Missing, Pen, Shape, Sign, named } from '../parts';
import { useLiveWords } from './words';
import './live.css';

const cover = (e: React.SyntheticEvent<HTMLImageElement>) => { const i = e.currentTarget; if (!i.src.endsWith('/coverr.jpg')) i.src = '/coverr.jpg'; };
/** Seconds are of no use to anybody here. */
const clock = (s: string) => String(s ?? '').replace(/^(\d{1,2}:\d{2}):\d{2}(\.\d+)?$/, '$1');

export default function Past({ ctl: c }: { ctl: ClientStreamsController }) {
  const w = useLiveWords(), p = w.past, { t, language } = useLanguage(), all = c.streams, kinds = [...new Set(all.map((s) => s.eventType).filter(Boolean))], narrowed = !!c.searchQuery || c.filterType !== 'all';
  const [first, ...rest] = c.filteredStreams, open = (s: CompletedStream, what: 'said' | 'filmed') => { c.setSelectedStream(s); if (what === 'said') c.setShowMessagesModal(true); else c.setShowVideosModal(true); };
  const shut = () => { c.setShowMessagesModal(false); c.setShowVideosModal(false); c.setSelectedStream(null); c.setSelectedVideo(null); };
  const Screen = ({ s, big }: { s: CompletedStream; big?: boolean }) => {
    const fresh = c.getUnviewedVideoCount(s), name = named(s.streamTitle || s.eventTitle), H = big ? 'h2' : 'h3';
    return (
      <li className="tv" data-big={big || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="tv-face"><img src={s.coverImage || '/coverr.jpg'} alt="" loading={big ? 'eager' : 'lazy'} onError={cover} />{fresh > 0 && <b className="tv-new">{p.fresh(fresh)}</b>}{s.duration && <span>{s.duration}</span>}</div>
        <div className="tv-say"><H>{name}</H><p>{[fmtDay(s.streamDate, language), clock(s.streamTime), s.eventType && t(s.eventType)].filter(Boolean).join(', ')}</p>{big && s.photographerName && <p>{p.by(named(s.photographerName))}</p>}{s.totalViewers > 0 && <p><b>{s.totalViewers.toLocaleString(language)}</b> {p.viewers}</p>}
          <div className="ln-acts"><button type="button" className={`ln-btn ${big ? 'ln-btn-pink' : 'ln-btn-2 ln-btn-line'}`} onClick={() => open(s, 'filmed')}>{p.clips(s.totalVideoMessages)}</button><button type="button" className={`ln-btn ln-btn-line ${big ? '' : 'ln-btn-2'}`} onClick={() => open(s, 'said')}>{p.chats(s.totalMessages)}</button><Dots label={p.more(name)} deeds={[{ word: p.gone, bad: true, go: () => c.setDeleteTarget(s) }]} /></div></div>
      </li>
    );
  };
  const at = c.selectedStream;
  return (
    <main className="ln kt" data-no-translate=""><div className="ln-in">
      {!c.streamsLoaded ? <><Top title={p.title} line={p.line} /><div role="status" style={{ marginTop: 30 }}><Shape h="min(46vw, 420px)" /></div></>
        : c.streamsError && !all.length ? <><Top title={p.title} line={p.line} /><Missing say={p.missing} again={w.again} onAgain={() => void c.fetchStreams()} /></>
          : !all.length ? <Nothing title={p.none} line={p.noneLine} />
            : <><Top title={p.title} line={p.line} />
              {all.length > 4 && <div className="kt-tools">{kinds.length > 1 && <Choice value={c.filterType} onChange={c.setFilterType} label={p.kind} options={[['all', p.all], ...kinds.map((k) => [k, t(k)] as [string, string])]} />}<Find value={c.searchQuery} onChange={c.setSearchQuery} label={p.find} /></div>}
              {!first ? <p className="hm-quiet"><b>{p.no}.</b> {p.noLine}</p> : <ul className="tvs">{!narrowed && <Screen s={first} big />}{(narrowed ? c.filteredStreams : rest).map((s) => <Screen key={s.id} s={s} />)}</ul>}</>}
      {at && c.showMessagesModal && <Said s={at} onClose={shut} />}
      {at && c.showVideosModal && <Filmed c={c} s={at} onClose={shut} />}
      {c.deleteTarget && <Sure bad title={p.sure} line={p.sureLine(named(c.deleteTarget.streamTitle))} yes={c.isDeleting ? p.deleting : p.yes} busy={c.isDeleting} error={c.deleteFailed ? p.failed : null} onYes={() => void c.handleDeleteStream()} onNo={() => c.setDeleteTarget(null)} />}
    </div></main>
  );
}

const Face = ({ src, name }: { src: string; name: string }) => <span className="say-face" aria-hidden="true">{name.replace(/^@/, '').charAt(0).toUpperCase()}
  {/* eslint-disable-next-line @next/next/no-img-element */}
  {src && <img src={src} alt="" loading="lazy" onError={(e) => { e.currentTarget.hidden = true; }} />}</span>;

function Said({ s, onClose }: { s: CompletedStream; onClose: () => void }) {
  const w = useLiveWords(), p = w.past;
  return (
    <Dialog labelledBy="lv-said" wide onClose={onClose} closeLabel={w.close}><h2 id="lv-said"><Pen text={p.said} brand={false} /></h2><p>{named(s.streamTitle)}</p>
      {!s.messages.length ? <p className="hm-quiet">{p.noSaid}</p> : <ul className="said" tabIndex={0} aria-labelledby="lv-said">{s.messages.map((m) => { const who = m.viewerUsername || p.guest; return <li key={m.id}><Face src={m.viewerAvatar} name={who} /><div><b>{named(who)}</b> <small>{m.time}</small><p>{m.message}</p></div></li>; })}</ul>}</Dialog>
  );
}

function Filmed({ c, s, onClose }: { c: ClientStreamsController; s: CompletedStream; onClose: () => void }) {
  const w = useLiveWords(), p = w.past, list = (c.streams.find((x) => x.id === s.id) ?? s).videoMessages, at = c.selectedVideo, play = (v: ViewerVideo) => { c.setSelectedVideo(v); if (!v.viewed) void c.markVideoAsViewed(s.id, v.id); };
  // The first one that nobody has seen yet stands ready; it plays when somebody presses it.
  const next = at ? list[list.findIndex((v) => v.id === at.id) + 1] : undefined;
  useEffect(() => { const v = c.videoRef.current; if (!v || !next) return; const go = () => play(next); v.addEventListener('ended', go); return () => v.removeEventListener('ended', go); }); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Dialog labelledBy="lv-film" wide onClose={onClose} closeLabel={w.close}><h2 id="lv-film"><Pen text={p.filmed} brand={false} /></h2><p>{named(s.streamTitle)}</p>
      {at && <figure className="film-now"><video ref={c.videoRef} key={at.id} src={at.videoUrl} controls playsInline preload="auto" onLoadedData={() => c.setIsVideoLoading(false)} onCanPlay={() => c.setIsVideoLoading(false)} onError={() => c.setIsVideoLoading(false)} aria-busy={c.isVideoLoading} /><figcaption>{named(at.viewerUsername || p.guest)}</figcaption></figure>}
      {!list.length ? <p className="hm-quiet">{p.noFilmed}</p> : (
        <ul className="film-all">{list.map((v) => { const who = named(v.viewerUsername || p.guest); return (
          <li key={v.id}><button type="button" onClick={() => play(v)} aria-label={`${p.play(who)}${v.viewed ? '' : `, ${p.isNew}`}`} aria-current={at?.id === v.id || undefined}>
            <span>{v.videoUrl ? <video src={`${v.videoUrl}#t=0.1`} muted playsInline preload="metadata" tabIndex={-1} aria-hidden="true" />
              // eslint-disable-next-line @next/next/no-img-element
              : <img src={v.thumbnailUrl || '/coverr.jpg'} alt="" onError={cover} />}<i aria-hidden="true"><Sign name="play" size={18} /></i>{!v.viewed && <b>{p.isNew}</b>}</span><em>{who}</em><small>{[v.duration, v.time].filter(Boolean).join(', ')}</small></button></li>); })}</ul>
      )}</Dialog>
  );
}
