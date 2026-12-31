'use client';
/**
 * The room from which somebody goes live. In the middle stands the picture as people will see it, under it three lamps (camera, sound,
 * internet) and one big button: turn on the camera, go live, take a break. Wishes, messages and the invitation stand beside it. Every step on
 * the server (start, resume, pause, stop, reset, republish) is the same as in StreamPreview.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type StreamPreview from '@/app/components/StreamPreview';
import StreamGiftOverlay from '@/app/components/StreamGiftOverlay';
import { useLanguage } from '@/app/context/LanguageContext';
import { useSay } from '@/lib/wishes/Say';
import { WHEPPlayer } from '@/lib/whip-client';
import { Share, Sure } from '../kit';
import { Few } from '../make/Making';
import { Pen, Sign, named } from '../parts';
import { useRoomWords } from './roomWords';
import { useCamera, useLoud } from './useCamera';
import './room.css';

type Props = Omit<React.ComponentProps<typeof StreamPreview>, 'embedded' | 'isOpen' | 'eventId' | 'colors' | 'theme'> & { eventId: string; wishes: ReactNode; /** How many wishes wait for an answer. */ waiting: number; invite: ReactNode; onChat: () => void };
type Tab = 'wishes' | 'invite';
/** What the connection can carry, and what suits it. */
const BEST = [['5 Mbps', '1500 kbps', '854 × 480'], ['10 Mbps', '2500 kbps', '1280 × 720'], ['25 Mbps', '4000 kbps', '1280 × 720'], ['50 Mbps', '6000 kbps', '1920 × 1080']];

/** The picture that arrives at the live service, for a studio program or another device that films. */
function useArriving(whepUrl: string | undefined, look: boolean) {
  const [far, setFar] = useState<MediaStream | null>(null);
  useEffect(() => {
    if (!whepUrl || !look) { setFar(null); return; }
    let gone = false, timer = 0, player: WHEPPlayer | null = null;
    const ask = async () => {
      const p = new WHEPPlayer(whepUrl);
      try {
        const s = await p.play();
        if (gone) { void p.stop(); return; }
        if (s.getTracks().length) { player = p; setFar(s); s.getTracks().forEach((t) => t.addEventListener('ended', again)); return; }
      } catch { /* nothing arrives yet */ }
      void p.stop(); if (!gone) timer = window.setTimeout(ask, 5000);
    };
    const again = () => { if (gone) return; void player?.stop(); player = null; setFar(null); timer = window.setTimeout(ask, 2000); };
    void ask();
    return () => { gone = true; window.clearTimeout(timer); void player?.stop(); };
  }, [whepUrl, look]);
  return far;
}

function Film({ stream }: { stream: MediaStream }) {
  const el = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (el.current && el.current.srcObject !== stream) { el.current.srcObject = stream; el.current.play?.()?.catch?.(() => undefined); } }, [stream]);
  return <video ref={el} playsInline muted autoPlay />;
}

export default function Room(p: Props) {
  const w = useRoomWords(), say = useSay(), { t } = useLanguage(), status = p.connectionStatus, live = status === 'connected', paused = status === 'paused', ended = status === 'ended', stopped = status === 'stopped', begun = live || paused;
  const [way, setWay] = useState<'camera' | 'studio'>('camera'), [tab, setTab] = useState<Tab>('wishes'), [asks, setAsks] = useState<'end' | 'leave' | 'share' | null>(null), [count, setCount] = useState(0), [going, setGoing] = useState(false), [shown, setShown] = useState(false), [copied, setCopied] = useState('');
  // Decided to go on air: from here the picture leaves this device, and the event goes live as soon as it has arrived.
  const [aired, setAired] = useState(false), cam = useCamera(way === 'camera' && !ended ? p.whipUrl : undefined, aired || begun, p.onStartStream), bars = useRef<HTMLSpanElement>(null), heard = useLoud(cam.muted ? null : cam.stream, bars), far = useArriving(p.whepUrl, !ended && !cam.stream && (way === 'studio' || live)), film = cam.stream ?? far;
  const ready = way === 'camera' ? !!cam.stream && !!p.whipUrl : !!far, onLine = aired || begun, filming = !!cam.stream && begun, hidden = p.isPublished === false && !ended, name = named(p.eventTitle);
  const link = `https://connekyt.com/user/events/live-stream?eventId=${encodeURIComponent(p.eventId)}${p.inviteToken ? `&token=${encodeURIComponent(p.inviteToken)}` : ''}`;

  const latest = useRef(p); useEffect(() => { latest.current = p; });
  const [told, setTold] = useState(false), announce = useCallback(() => { setGoing(true); setTold(true); Promise.resolve(latest.current.onResumeStream() as unknown).finally(() => setGoing(false)); }, []);
  const air = useCallback(() => { if (way === 'camera') { setGoing(true); setAired(true); } else announce(); }, [way, announce]);
  const arrived = aired && !told && cam.sending === 'yes';
  useEffect(() => { if (arrived) announce(); }, [arrived, announce]);
  // A studio program is on air as soon as its picture arrives. Those who asked to be told still have to be told, once.
  const [sawOff, setSawOff] = useState(false); if (!sawOff && status === 'disconnected' && p.whipUrl) setSawOff(true);
  const untold = way === 'studio' && live && sawOff && !told;
  // The server said no, or the line would not hold: nothing more is sent.
  const refused = aired && !begun && !going && !!p.error, failed = aired && !begun && cam.sending === 'bad';
  useEffect(() => { if (refused) { setAired(false); setTold(false); } if (failed) setGoing(false); }, [refused, failed]);
  // Three seconds to breathe in, and to change one's mind.
  useEffect(() => { if (!count) return; const x = window.setTimeout(() => { if (count === 1) { setCount(0); air(); } else setCount(count - 1); }, 1000); return () => window.clearTimeout(x); }, [count, air]);
  // Closing the tab by mistake would switch the camera off in front of everybody.
  useEffect(() => { if (!filming) return; const hold = (e: BeforeUnloadEvent) => { e.preventDefault(); }; window.addEventListener('beforeunload', hold); return () => window.removeEventListener('beforeunload', hold); }, [filming]);
  const leave = () => { if (filming) setAsks('leave'); else p.onClose(); }, way2 = useRef(leave); useEffect(() => { way2.current = leave; });
  useEffect(() => {
    const was = document.body.style.overflow; document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.dg')) way2.current(); };
    document.addEventListener('keydown', key); return () => { document.body.style.overflow = was; document.removeEventListener('keydown', key); };
  }, []);
  const copy = (text: string, what: string) => navigator.clipboard.writeText(text).then(() => { setCopied(what); window.setTimeout(() => setCopied(''), 2200); }).catch(() => undefined);
  const off = () => { setAired(false); setGoing(false); setTold(false); cam.off(); }, end = () => { setAsks(null); off(); p.onEndStream(); };

  const tone = live ? 'live' : paused ? 'paused' : stopped ? 'stopped' : ended ? 'ended' : ready ? 'ready' : 'off', trouble = cam.trouble ? w[cam.trouble] : p.error ? t(p.error) : '';
  const lamp = (label: string, on: 'yes' | 'try' | 'no' | 'bad', say: string, more?: ReactNode) => <li data-on={on}><i aria-hidden="true" /><p><b>{label}</b><span>{say}</span></p>{more}</li>;
  const turnOn = <button type="button" className="ln-btn ln-btn-pink rm-go" disabled={cam.opening} onClick={() => void cam.on()}>{cam.opening ? w.opening : begun || stopped ? w.onAgain : w.on}</button>;
  const stopIt = <button type="button" className="ln-btn ln-btn-line" onClick={() => setAsks('end')}>{stopped ? w.forGood : w.end}</button>;

  return (
    <div className="ln rm" role="dialog" aria-modal="true" aria-label={name} data-state={tone}>
      <header data-no-translate=""><button type="button" className="kt-round" onClick={leave} aria-label={w.back}><Sign name="left" size={22} /></button><h1>{name}</h1>
        <p className="rm-tally" data-tone={tone} role="status">{w.state[tone]}</p>{begun && <p className="rm-seen"><b>{w.watching(p.viewerCount ?? 0)}</b>{(p.peakViewers ?? 0) > 1 && <span>{w.most(p.peakViewers ?? 0)}</span>}</p>}
        <button type="button" className="ln-btn ln-btn-2 ln-btn-line" onClick={() => setAsks('share')}>{w.share}</button></header>
      <div className="rm-floor">
        <main data-no-translate="">
          <div className="rm-screen">
            {film && !ended && !stopped ? <Film stream={film} /> : null}
            {(!film || ended || stopped || paused) && <div className="rm-say">{ended ? <><h2><Pen text={w.ended} brand={false} /></h2><p>{say(w.endedLine)}</p></> : stopped ? <><h2><Pen text={w.stopped} brand={false} /></h2><p>{w.stoppedLine}</p></> : paused ? <><h2><Pen text={w.paused} brand={false} /></h2><p>{w.pausedLine}</p></> : live ? <p>{w.liveLost}</p> : way === 'camera' ? <><Sign name="camera" size={46} /><h2><Pen text={w.off} brand={false} /></h2><p>{w.offLine}</p></> : <><Sign name="live" size={46} /><p>{w.arrivesNot}</p></>}</div>}
            {live && <span className="rm-air">{w.state.live}</span>}
            {count > 0 && <div className="rm-count" role="status"><p>{w.count}</p><b key={count}>{count}</b><button type="button" className="ln-btn ln-btn-line" onClick={() => setCount(0)}>{w.stop}</button></div>}
            <StreamGiftOverlay eventId={p.eventId} active />
          </div>
          {trouble && <p className="wrong rm-wrong" role="alert">{trouble}</p>}
          {!ended && <ul className="rm-lamps">
            {way === 'camera' ? <>
              {lamp(w.lamps.camera, cam.stream ? 'yes' : 'no', cam.stream ? w.cameraOn : w.cameraOff)}
              {lamp(w.lamps.sound, cam.muted || !cam.stream ? 'no' : heard ? 'yes' : 'try', !cam.stream ? w.cameraOff : cam.muted ? w.soundOff : heard ? w.soundOn : w.soundQuiet, <span ref={bars} className="rm-loud" aria-hidden="true">{[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} style={{ '--i': i } as React.CSSProperties} />)}</span>)}
              {!onLine ? lamp(w.lamps.line, ready ? 'yes' : cam.stream ? 'try' : 'no', ready ? w.lineReady : cam.stream ? w.lineTry : w.lineOff) : lamp(w.lamps.line, cam.sending === 'yes' ? 'yes' : cam.sending === 'bad' ? 'bad' : cam.stream ? 'try' : 'no', cam.sending === 'yes' ? w.lineOn : cam.sending === 'bad' ? w.lineBad : cam.stream ? w.lineTry : w.lineOff)}
            </> : lamp(w.lamps.camera, far ? 'yes' : 'no', far ? w.arrives : w.arrivesNot)}
          </ul>}
          <div className="rm-desk">
            {ended ? p.onResetStream && <button type="button" className="ln-btn ln-btn-pink rm-go" onClick={p.onResetStream}>{w.fresh}</button> : <>
              {way === 'camera' && !cam.stream && turnOn}
              {way === 'camera' && cam.sending === 'bad' && <button type="button" className="ln-btn ln-btn-pink rm-go" onClick={cam.again}>{w.retry}</button>}
              {way === 'studio' && !p.whipUrl && <button type="button" className="ln-btn ln-btn-pink rm-go" onClick={p.onStartStream}>{w.linkGet}</button>}
              {!begun && !stopped && ((way === 'camera' && cam.stream && cam.sending !== 'bad') || (way === 'studio' && p.whipUrl)) && <button type="button" className="ln-btn ln-btn-red rm-go" disabled={going || count > 0 || (way === 'camera' && !ready)} onClick={() => setCount(3)}>{going ? w.going : way === 'camera' && !ready ? w.connecting : w.go}</button>}
              {stopped && (cam.stream || way === 'studio') && <button type="button" className="ln-btn ln-btn-red rm-go" disabled={going || (way === 'camera' && !ready)} onClick={air}>{going ? w.going : w.again}</button>}
              {paused && <button type="button" className={`ln-btn ${film ? 'ln-btn-red rm-go' : 'ln-btn-line'}`} disabled={going} onClick={announce}>{w.resume}</button>}
              {untold && <button type="button" className="ln-btn ln-btn-red rm-go" disabled={going} onClick={announce}>{w.tell}</button>}
              {live && <button type="button" className="ln-btn ln-btn-navy" onClick={p.onPauseStream}>{w.pause}</button>}
              {(begun || stopped) && stopIt}
              {cam.stream && <><button type="button" className="ln-btn ln-btn-line" aria-pressed={cam.muted} onClick={cam.mute}>{cam.muted ? w.unmute : w.mute}</button>{cam.many && <button type="button" className="ln-btn ln-btn-line" onClick={() => void cam.other()}>{w.other}</button>}{!live && <button type="button" className="ln-text" onClick={off}>{w.out}</button>}</>}
            </>}
          </div>
          {hidden && p.onPublishAgain && <p className="kt-note rm-hid">{w.publishLine} <button type="button" className="ln-text" onClick={p.onPublishAgain}>{w.publish}</button></p>}
          {!ended && !live && !cam.stream && <section className="rm-ways"><h2>{w.ways}</h2><Few label={w.ways} value={way} onPick={setWay} options={[{ value: 'camera', label: w.camera, note: w.cameraWay, sign: 'camera' }, { value: 'studio', label: w.studio, note: w.studioWay, sign: 'live' }]} /></section>}
          {way === 'studio' && !ended && <section className="rm-studio">
            {p.whipUrl && <><h2>{w.link}</h2><div className="kt-link"><input readOnly aria-label={w.link} type={shown ? 'text' : 'password'} value={p.whipUrl} onFocus={(e) => e.target.select()} /><button type="button" className="ln-btn ln-btn-line" onClick={() => setShown(!shown)}>{shown ? w.hide : w.show}</button><button type="button" className="ln-btn ln-btn-navy" onClick={() => void copy(p.whipUrl!, 'link')}>{copied === 'link' ? w.copied : w.copy}</button></div><p className="ln-fine">{w.linkLine}</p></>}
            <ol>{w.steps.map((s) => <li key={s}>{s}</li>)}</ol>
            <details className="mk-more"><summary>{w.best}</summary><div><table><thead><tr>{w.bestHead.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{BEST.map((r) => <tr key={r[0]}>{r.map((x) => <td key={x}>{x}</td>)}</tr>)}</tbody></table><p className="ln-fine">{w.bestTip}</p></div></details>
          </section>}
        </main>
        <aside><div className="ln-chips" role="group" data-no-translate=""><button type="button" className="ln-chip" aria-pressed={tab === 'wishes'} onClick={() => setTab('wishes')}>{say(w.tabs.wishes)}{p.waiting > 0 ? ` ${p.waiting}` : ''}</button><button type="button" className="ln-chip" aria-pressed={tab === 'invite'} onClick={() => setTab('invite')}>{w.tabs.invite}</button><button type="button" className="ln-chip" onClick={p.onChat}>{w.tabs.chat}</button></div>
          <div className="lv rm-side">{tab === 'wishes' ? p.wishes : <>{p.inviteToken && <section className="rm-code" data-no-translate=""><p>{w.code}<b>{p.inviteToken}</b></p><button type="button" className="ln-btn ln-btn-2 ln-btn-line" onClick={() => void copy(p.inviteToken!, 'code')}>{copied === 'code' ? w.copied : w.copy}</button></section>}{p.invite}</>}</div></aside>
      </div>
      {asks === 'end' && <Sure title={w.endSure} line={w.endLine} yes={w.endYes} bad onNo={() => setAsks(null)} onYes={end} />}
      {asks === 'leave' && <Sure title={w.leaveSure} line={w.leaveLine} yes={w.leaveYes} bad onNo={() => setAsks(null)} onYes={() => { off(); p.onClose(); }} />}
      {asks === 'share' && <Share title={w.share} line={p.inviteToken ? w.shareLine : undefined} link={link} code={p.inviteToken} text={name} file="connekyt-live.png" onClose={() => setAsks(null)} />}
    </div>
  );
}
