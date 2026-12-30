'use client';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { GENERIC_OPERATOR_ICON } from '@/lib/payments/operatorIcons';
import { Visa } from './PayCard';
import type { ChooserMethod } from './PaymentMethodChooser';
import type { PayFace } from './PayWindow';

/** The light of the window: the glow, the deep end of it that the words stand on, and the screen of the phone. One for each brand. */
type Light = [glow: string, deep: string, screen: string];
const HOUSE: Light = ['#a8156c', '#062a63', '#083A85'], BANK: Light = ['#3558f5', '#080f30', '#1434CB'];
const LIGHTS: Record<string, Light> = {
  momo: ['#e8ae00', '#00293f', '#004f71'], airtel: ['#f0222f', '#44020a', '#d8131e'], mpesa: ['#35a02a', '#052b0b', '#1c7f2a'], vodafone: ['#ec1010', '#430000', '#cf0000'], orange: ['#f27400', '#371800', '#d96100'],
  'mixx-tz': ['#e3bb00', '#001d4d', '#00377b'], 'mixx-sn': ['#e3bb00', '#001d4d', '#00377b'], zamtel: ['#1aa840', '#032c0f', '#11852c'], halopesa: ['#f25c1d', '#3f1200', '#d94d13'],
};
const ENDS: Partial<Record<PayFace, Light>> = { success: ['#12b36f', '#03301f', '#0b7a4b'], declined: ['#d32743', '#38040f', '#b8001f'], unknown: ['#c98a10', '#2d1f03', '#8a5c00'] };
const nameOf = (image: string) => image.replace(/^.*\//, '').replace(/\.\w+$/, '');

export function lightOf(face: PayFace, method?: ChooserMethod): CSSProperties {
  const [a, b, c] = ENDS[face] ?? (!method ? HOUSE : method.id === 'card' ? BANK : LIGHTS[nameOf(method.image)] ?? HOUSE);
  return { '--t1': a, '--t2': b, '--t3': c } as CSSProperties;
}

/** A sum whose figures roll to their new place. The text itself is written once, for everybody who reads or copies it. */
export function Roll({ text }: { text: string }) {
  return (
    <strong className="pay-roll" style={{ '--len': Math.max(text.length, 8) } as CSSProperties}>
      <span className="pay-only">{text}</span>
      <span className="pay-figs" aria-hidden="true">{[...text].map((x, i) => (/\d/.test(x) ? <i key={text.length - i} style={{ '--n': x, '--at': i } as CSSProperties} /> : <b key={text.length - i} data-x={x === ' ' ? ' ' : x} />))}</span>
    </strong>
  );
}

const MARK: Partial<Record<PayFace, string>> = { success: 'm5 12.5 4.5 4.5L19 7.5', declined: 'M6 6l12 12M18 6 6 18', unknown: 'M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.1-1.5 2.3M12 18v.01' };

/**
 * What the person pays with, standing in the room: a phone or their bank cards. Only a picture of what is chosen and of what is happening;
 * nothing on it can be pressed, and it never shows a place for a PIN, because nobody should learn to type one on a web page.
 */
export default function Stage({ face, method, methods, number, money, ask, emblem }: { face: PayFace; method?: ChooserMethod; methods: ChooserMethod[]; /** The number as it is being typed. */ number: string; money: string; ask: string; /** What is paid for, a gift for example: it stands here until a way to pay is chosen. */ emblem?: ReactNode }) {
  const card = method?.id === 'card', apps = methods.filter((m) => m.id !== 'card').slice(0, 4), show = emblem ? 'gift' : !method ? (apps.length ? 'both' : 'card') : card ? 'card' : 'phone', mark = MARK[face];
  const scene = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scene.current, room = el?.closest<HTMLElement>('.pay');
    if (!el || !room || !window.matchMedia?.('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
    let frame = 0;
    const lean = (e: PointerEvent) => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { el.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3)); el.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3)); }); };
    room.addEventListener('pointermove', lean);
    return () => { cancelAnimationFrame(frame); room.removeEventListener('pointermove', lean); };
  }, []);
  return (
    <div ref={scene} className="pay-scene" data-show={show} aria-hidden="true">
      <div className="pay-waves"><i /><i /><i /></div>
      <div className="pay-obj pay-device"><div className="pay-float">
        {Array.from({ length: 7 }, (_, i) => <i key={i} className="pay-edge" style={{ '--z': i } as CSSProperties} />)}
        <div className="pay-screen">
          <span className="pay-island" />
          {method && !card ? (
            <div className="pay-app" key={method.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={method.image} alt="" onError={(e) => { if (!e.currentTarget.dataset.fallback) { e.currentTarget.dataset.fallback = '1'; e.currentTarget.src = GENERIC_OPERATOR_ICON; } }} />
              <b data-x={method.name} /><span className="pay-typed" data-x={number || '•••  •••  •••'} />
              {face === 'processing' && <div className="pay-bubble"><b data-x="Connekyt" /><em data-x={money} /><span data-x={ask} /><i /></div>}
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <div className="pay-home">{apps.map((m) => <img key={m.id} src={m.image} alt="" />)}</div>
          )}
          <span className="pay-glass" />
        </div>
      </div></div>
      <div className="pay-obj pay-cards"><div className="pay-float">
        <div className="pay-plastic" data-kind="mastercard"><i className="pay-chip" /><svg viewBox="0 0 76 48"><circle cx="24" cy="24" r="22" fill="#EB001B" /><circle cx="52" cy="24" r="22" fill="#F79E1B" /><path d="M38 7.03a22 22 0 0 1 0 33.94a22 22 0 0 1 0-33.94z" fill="#FF5F00" /></svg></div>
        <div className="pay-plastic" data-kind="visa"><i className="pay-chip" /><span data-x="••••  ••••  ••••  ••••" /><Visa size={78} /></div>
      </div></div>
      <div className="pay-obj pay-present"><div className="pay-float">{emblem}</div></div>
      {mark && <span className="pay-mark" data-kind={face}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d={mark} pathLength={1} /></svg></span>}
    </div>
  );
}

/** Paper that flies when the money has arrived. It hangs on the page and not on the window, because the window closes half a second later. */
export function celebrate() {
  if (typeof document === 'undefined' || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return;
  const rain = document.createElement('div'), from = document.querySelector('.pay-scene')?.getBoundingClientRect();
  rain.className = 'pay-paper'; rain.setAttribute('aria-hidden', 'true');
  if (from) { rain.style.left = `${from.left + from.width / 2}px`; rain.style.top = `${from.top + from.height / 2}px`; }
  const colours = ['#F20C8F', '#ffcb05', '#fff', '#5b8dff', '#17c47a'];
  for (let i = 0; i < 54; i++) {
    const bit = document.createElement('i'), way = Math.random() * Math.PI * 2, far = 120 + Math.random() * 420;
    bit.style.cssText = `--x:${Math.round(Math.cos(way) * far)}px;--y:${Math.round(Math.sin(way) * far * 0.7 - 190)}px;--r:${Math.round(Math.random() * 900 - 450)}deg;--s:${(1.5 + Math.random() * 1.1).toFixed(2)}s;background:${colours[i % colours.length]};width:${6 + (i % 4) * 2}px;height:${i % 3 ? 14 : 8}px;border-radius:${i % 5 ? 2 : 9}px`;
    rain.append(bit);
  }
  document.body.append(rain);
  window.setTimeout(() => rain.remove(), 2900);
}
