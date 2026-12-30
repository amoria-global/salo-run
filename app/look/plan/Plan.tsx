'use client';
/**
 * The window in which somebody plans an event. What stands in each step, every rule and every sum is that of HybridEventWizardModal; this is
 * the room around it. The way is five numbers with a name, and the name of the step is read out when it changes.
 */
import { useId, type ReactNode, type Ref } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import Dialog from '../Dialog';
import Making, { Band, Pic } from '../make/Making';
import Poster from '../make/Poster';
import { Pen, Sign, named } from '../parts';
import { usePlanWords } from './words';
import './plan.css';

type Props = {
  step: 'session' | 1 | 2 | 3 | 4 | 5 | 'done'; body: Ref<HTMLDivElement>; children: ReactNode; saving: boolean; sending: boolean; /** Which of the three things is being worked out, or null. */ working: number | null; money: string; error: string | null; asked: number;
  resume: { what: string; where: string; step: number; dropping: boolean; yes: () => void; no: () => void } | null; onBack: () => void; onNext: () => void; onPublish: () => void; onDone: () => void; onClose: () => void; /** The place of the photos is chosen. */ onSession?: (where: 'INDOOR' | 'OUTDOOR') => void; /** What is known already, for the poster. */ poster?: { src?: string; title?: string; day?: string; time?: string; place?: string };
};
export default function Plan({ step, body, children, saving, sending, working, money, error, asked, resume, onBack, onNext, onPublish, onDone, onClose, onSession, poster }: Props) {
  const w = usePlanWords(), { t, language } = useLanguage(), id = useId(), n = typeof step === 'number' ? step : 0;
  if (resume) return (
    <Dialog labelledBy={id} busy={resume.dropping} onClose={onClose} closeLabel={w.close}><h2 id={id}><Pen text={w.resume} brand={false} /></h2><p>{w.resumeLine(named(t(resume.what)), named(resume.where), resume.step)}</p>
      <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={resume.dropping} onClick={resume.no}>{resume.dropping ? w.dropping : w.resumeNo}</button><button type="button" className="ln-btn ln-btn-pink" disabled={resume.dropping} onClick={resume.yes}>{w.resumeYes}</button></div></Dialog>
  );
  const heading = step === 'session' ? w.session : step === 'done' ? w.done : `${w.steps[n - 1]}`, d = poster?.day ? new Date(`${poster.day}T12:00`).toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  return (
    <Making label={w.make.replace(/[{}]/g, '')} thing={<Poster src={step === 'session' ? undefined : poster?.src} title={step === 'session' ? '' : named(poster?.title)} day={step === 'session' ? '' : poster?.day ?? ''} time={step === 'session' ? '' : poster?.time ?? ''} place={step === 'session' ? '' : named(poster?.place)} />} band={<Band src={step === 'session' ? undefined : poster?.src} title={step === 'session' ? w.make.replace(/[{}]/g, '') : named(poster?.title)} line={step === 'session' ? '' : d} />}
      steps={n > 0 ? w.steps : undefined} step={n || 1} title={heading} line={step === 'session' ? w.sessionLine : undefined} back={n > 0 && working === null ? onBack : undefined} onClose={onClose} busy={sending} error={error ? t(error) : null} turn={String(step)}
      foot={n > 0 && working === null ? <><p role="status"><small>{saving ? w.saving : w.saved}</small></p>{n < 5 ? <button type="button" className="ln-btn ln-btn-pink" onClick={onNext}>{w.next}</button> : <button type="button" className="ln-btn ln-btn-pink" disabled={sending} onClick={onPublish}>{sending ? w.publishing : w.publish}</button>}</> : undefined}>
      <div ref={body} className="pl-body tm" data-translate="">
        {working !== null ? <div className="pl-work" role="status" data-no-translate=""><i aria-hidden="true"><b /><b /><b /></i><h3>{w.busy}</h3><p>{working === 0 ? w.busyLine[0] : working === 1 ? w.busyLine[1] : w.busyLine[2](money)}</p></div>
          : step === 'done' ? <div className="pl-done" data-no-translate=""><h3>{asked > 0 ? w.asked(asked) : w.nobody}</h3><p>{asked > 0 ? w.askedLine : w.nobodyLine}</p><button type="button" className="ln-btn ln-btn-pink" onClick={onDone}>{w.follow}</button></div>
          : step === 'session' && onSession ? <div className="mk-rooms" data-no-translate="">{(['INDOOR', 'OUTDOOR'] as const).map((k) => <button key={k} type="button" onClick={() => onSession(k)}><Pic src={`/made/plan/${k === 'INDOOR' ? 'studio' : 'event'}.webp`} /><span><b>{k === 'INDOOR' ? w.inside : w.outside}</b>{k === 'INDOOR' ? w.insideLine : w.outsideLine}</span></button>)}</div> : children}
      </div>
    </Making>
  );
}

/** The question before it: choose somebody, or let them come. */
export function Ways({ onFind, onAsk, onClose }: { onFind: () => void; onAsk: () => void; onClose: () => void }) {
  const w = usePlanWords(), id = useId();
  return (
    <Dialog labelledBy={id} wide onClose={onClose} closeLabel={w.close}><h2 id={id}><Pen text={w.how} brand={false} /></h2>
      <div className="pl-ways"><button type="button" onClick={onFind}><Sign name="search" size={30} /><b>{w.find}</b><span>{w.findLine}</span></button><button type="button" onClick={onAsk}><Sign name="live" size={30} /><b>{w.ask}</b><span>{w.askLine}</span></button></div>
      <p className="ln-fine">{w.safe}</p></Dialog>
  );
}
