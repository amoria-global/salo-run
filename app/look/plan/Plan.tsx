'use client';
/**
 * The window in which somebody plans an event. What stands in each step, every rule and every sum is that of HybridEventWizardModal; this is
 * the room around it. The way is five numbers with a name, and the name of the step is read out when it changes.
 */
import { useEffect, useId, useRef, type ReactNode, type Ref } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import Dialog from '../Dialog';
import { Pen, Sign, named } from '../parts';
import { usePlanWords } from './words';
import './plan.css';

type Props = {
  step: 'session' | 1 | 2 | 3 | 4 | 5 | 'done'; body: Ref<HTMLDivElement>; children: ReactNode; saving: boolean; sending: boolean; /** Which of the three things is being worked out, or null. */ working: number | null; money: string; error: string | null; asked: number;
  resume: { what: string; where: string; step: number; dropping: boolean; yes: () => void; no: () => void } | null; onBack: () => void; onNext: () => void; onPublish: () => void; onDone: () => void; onClose: () => void;
};
export default function Plan({ step, body, children, saving, sending, working, money, error, asked, resume, onBack, onNext, onPublish, onDone, onClose }: Props) {
  const w = usePlanWords(), { t } = useLanguage(), id = useId(), n = typeof step === 'number' ? step : 0, top = useRef<HTMLDivElement>(null);
  // Another step begins at its beginning.
  useEffect(() => { top.current?.closest('.dg')?.scrollTo({ top: 0 }); }, [step]);
  if (resume) return (
    <Dialog labelledBy={id} busy={resume.dropping} onClose={onClose} closeLabel={w.close}><h2 id={id}><Pen text={w.resume} brand={false} /></h2><p>{w.resumeLine(named(t(resume.what)), named(resume.where), resume.step)}</p>
      <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={resume.dropping} onClick={resume.no}>{resume.dropping ? w.dropping : w.resumeNo}</button><button type="button" className="ln-btn ln-btn-pink" disabled={resume.dropping} onClick={resume.yes}>{w.resumeYes}</button></div></Dialog>
  );
  return (
    <Dialog labelledBy={id} wide busy={sending} onClose={onClose} closeLabel={w.close}>
      <div ref={top} className="pl">
        <header><h2 id={id}><Pen text={step === 'session' ? w.session : step === 'done' ? w.done : w.make} brand={false} /></h2>
          {n > 0 && <><ol className="pl-way" aria-hidden="true">{w.steps.map((s, i) => <li key={s} data-state={i + 1 < n ? 'done' : i + 1 === n ? 'now' : undefined}><b>{i + 1 < n ? <Sign name="check" size={18} /> : i + 1}</b><span>{s}</span></li>)}</ol><p className="ln-hear" role="status">{w.at(n, w.steps[n - 1])}</p></>}
        </header>
        <div ref={body} className="pl-body tm" data-translate="">
          {working !== null ? <div className="pl-work" role="status" data-no-translate=""><i aria-hidden="true"><b /><b /><b /></i><h3>{w.busy}</h3><p>{working === 0 ? w.busyLine[0] : working === 1 ? w.busyLine[1] : w.busyLine[2](money)}</p></div>
            : step === 'done' ? <div className="pl-done" data-no-translate=""><h3>{asked > 0 ? w.asked(asked) : w.nobody}</h3><p>{asked > 0 ? w.askedLine : w.nobodyLine}</p><button type="button" className="ln-btn ln-btn-pink" onClick={onDone}>{w.follow}</button></div> : children}
        </div>
        {error && <p className="wrong" role="alert">{t(error)}</p>}
        {(n > 0 || step === 'session') && working === null && <footer>{n > 0 && <button type="button" className="ln-btn ln-btn-line" disabled={sending} onClick={onBack}>{w.back}</button>}<span>{n > 0 ? (saving ? w.saving : w.saved) : ''}</span>{n > 0 && (n < 5 ? <button type="button" className="ln-btn ln-btn-pink" onClick={onNext}>{w.next}</button> : <button type="button" className="ln-btn ln-btn-pink" disabled={sending} onClick={onPublish}>{sending ? w.publishing : w.publish}</button>)}</footer>}
      </div>
    </Dialog>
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
