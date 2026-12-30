'use client';
/** On the page of an event: where the contract stands, and the way to it. Nothing at all where there is none. */
import Link from 'next/link';
import { Pen, Sign } from '../parts';
import { isDeal, type Deal, type NoDeal } from './deal';
import { useDealWords } from './words';
import './deal.css';

export default function DealNote({ deal: d, role, eventId }: { deal: Deal | NoDeal | null; role: string; eventId: string }) {
  const w = useDealWords();
  if (!d || d.status === 'NONE') return null;
  const mine = isDeal(d) && d.canSign, done = isDeal(d) && d.status === 'SIGNED', line = !isDeal(d) ? w.noteWait : done ? w.noteDone : mine ? (d.required ? `${w.noteMine} ${w.noteOpen}` : w.noteMine) : w.noteOther;
  return (
    <section className="dl-note" data-tone={done ? 'good' : 'wait'} aria-labelledby="dl-note"><Sign name={done ? 'check' : 'pen'} size={30} /><div><h2 id="dl-note" className="kt-h"><Pen text={w.note} brand={false} /></h2><p>{line}</p></div>
      {isDeal(d) && <Link href={`/user/${role}/contracts/event/${eventId}`} className={`ln-btn ${mine ? 'ln-btn-pink' : 'ln-btn-line'}`}>{mine ? w.openSign : w.open}</Link>}</section>
  );
}
