'use client';
/**
 * The camera of this device: shown here at once, and sent to the live service only when {@code send} says so. The server takes an arriving
 * picture for being live, so nothing may leave this device before the person has decided to go on air. A connection that breaks off is tried again a few times before the person is asked.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { WHIPClient } from '@/lib/whip-client';

export type Trouble = 'denied' | 'missing' | 'taken' | 'broken' | 'line' | 'lineGone';
export type Sending = 'no' | 'trying' | 'yes' | 'bad';
const TRIES = 5;

export function whyNot(e: unknown): Trouble {
  const { name = '', message = '' } = (e ?? {}) as Error, all = `${name} ${message}`;
  return /NotAllowed|Permission|Security/i.test(all) ? 'denied' : /NotFound|Overconstrained/i.test(all) ? 'missing' : /NotReadable|TrackStart|in use/i.test(all) ? 'taken' : 'broken';
}

export function useCamera(whipUrl: string | undefined, send: boolean, getAddress: () => void) {
  const [stream, setStream] = useState<MediaStream | null>(null), [opening, setOpening] = useState(false), [trouble, setTrouble] = useState<Trouble | null>(null), [sending, setSending] = useState<Sending>('no'), [muted, setMuted] = useState(false), [many, setMany] = useState(false), [round, setRound] = useState(0);
  const now = useRef<MediaStream | null>(null), client = useRef<WHIPClient | null>(null), tries = useRef(0);

  const cut = useCallback(() => { const c = client.current; client.current = null; void c?.stop(); }, []);
  const off = useCallback(() => { cut(); now.current?.getTracks().forEach((t) => t.stop()); now.current = null; tries.current = 0; setStream(null); setSending('no'); setMuted(false); setTrouble(null); }, [cut]);
  useEffect(() => () => { cut(); now.current?.getTracks().forEach((t) => t.stop()); }, [cut]);

  const on = async () => {
    setOpening(true); setTrouble(null);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      now.current = s; tries.current = 0; setStream(s);
      if (!whipUrl) getAddress();
      navigator.mediaDevices.enumerateDevices?.().then((all) => setMany(all.filter((d) => d.kind === 'videoinput').length > 1)).catch(() => undefined);
    } catch (e) { setTrouble(navigator.mediaDevices ? whyNot(e) : 'missing'); } finally { setOpening(false); }
  };

  // Only on air is the picture sent.
  useEffect(() => {
    if (!stream || !whipUrl || !send) { setSending('no'); return; }
    let gone = false, timer = 0;
    setSending('trying');
    const broke = () => {
      if (gone) return; gone = true; cut();
      if (tries.current < TRIES) { tries.current += 1; setSending('trying'); setTrouble('line'); timer = window.setTimeout(() => setRound((n) => n + 1), 2500); } else { setSending('bad'); setTrouble('lineGone'); }
    };
    const c = new WHIPClient(whipUrl, (state) => { if (gone) return; if (state === 'connected') { tries.current = 0; setSending('yes'); setTrouble(null); } else if (state === 'failed') broke(); });
    client.current = c;
    c.publish(stream).then(() => { if (gone) void c.stop(); else setSending('yes'); }).catch(broke);
    return () => { gone = true; window.clearTimeout(timer); if (client.current === c) cut(); };
  }, [stream, whipUrl, send, round, cut]);

  // A phone that falls asleep films nothing.
  useEffect(() => {
    if (!stream) return;
    let lock: { release: () => Promise<void> } | null = null, gone = false;
    const hold = () => { if (document.visibilityState === 'visible') (navigator as { wakeLock?: { request: (k: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request('screen').then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => undefined); };
    hold(); document.addEventListener('visibilitychange', hold);
    return () => { gone = true; document.removeEventListener('visibilitychange', hold); void lock?.release().catch(() => undefined); };
  }, [stream]);

  const mute = () => { const next = !muted; now.current?.getAudioTracks().forEach((t) => { t.enabled = !next; }); setMuted(next); };
  /** The next camera of the device, without breaking the connection. Many phones open only one at a time, so the first is closed before. */
  const other = async () => {
    const s = now.current, old = s?.getVideoTracks()[0]; if (!s || !old) return;
    const all = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput'), at = all.findIndex((d) => d.deviceId === old.getSettings().deviceId), next = all[(at + 1) % all.length];
    old.stop();
    const open = (video: MediaTrackConstraints | boolean) => navigator.mediaDevices.getUserMedia({ video }).then((x) => x.getVideoTracks()[0]);
    try {
      const track = await open({ deviceId: { exact: next.deviceId } }).catch(() => open(true));
      s.removeTrack(old); s.addTrack(track); await client.current?.swap(track);
    } catch (e) { setTrouble(whyNot(e)); }
  };
  return { stream, opening, trouble, sending, muted, many, on, off, mute, other, again: () => { tries.current = 0; setTrouble(null); setRound((n) => n + 1); } };
}

/** How loud it is, drawn straight onto the bars, and whether anything was heard in the last seconds. */
export function useLoud(stream: MediaStream | null, bars: React.RefObject<HTMLElement | null>) {
  const [heard, setHeard] = useState(false);
  useEffect(() => {
    if (!stream?.getAudioTracks().length || typeof AudioContext === 'undefined') { setHeard(false); return; }
    const ctx = new AudioContext(), meter = ctx.createAnalyser(), data = new Uint8Array(256); meter.fftSize = 256;
    ctx.createMediaStreamSource(stream).connect(meter);
    let last = 0;
    const timer = window.setInterval(() => {
      meter.getByteTimeDomainData(data);
      const loud = Math.min(1, Math.sqrt(data.reduce((n, x) => n + ((x - 128) / 128) ** 2, 0) / data.length) * 5);
      bars.current?.style.setProperty('--loud', loud.toFixed(2)); if (loud > 0.08) last = Date.now(); setHeard(Date.now() - last < 6000);
    }, 90);
    return () => { window.clearInterval(timer); void ctx.close(); };
  }, [stream, bars]);
  return heard;
}
