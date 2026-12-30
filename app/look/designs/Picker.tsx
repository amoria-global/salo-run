'use client';
/** Every design with the person's own photos in it, so nobody has to imagine anything. A choice is made at once; closing keeps it. */
import { useId } from 'react';
import Dialog from '../Dialog';
import { Pen, Sign } from '../parts';
import Print from './Print';
import { DESIGNS, isSingle, useDesignWords, type Design } from './designs';
import './designs.css';

function Swatch({ design, photos }: { design: Design; photos: string[] }) {
  const at = (i: number) => photos[i] ?? photos[0];
  // eslint-disable-next-line @next/next/no-img-element
  const img = (i: number) => (at(i) ? <img key={i} src={at(i)} alt="" loading="lazy" /> : <i key={i} />);
  return (
    <span className="sw-room" data-room={design} aria-hidden="true">
      {isSingle(design) ? <><Print design={design} src={at(0)} /><Print design={design} src={at(1)} /></> : design === 'leather' ? <span className="sw-pages"><Print design="leather" src={at(0)} /><Print design="leather" src={at(1)} /></span> : <span className={design === 'magazine' ? 'sw-mag' : 'sw-own'}>{(design === 'magazine' ? [0, 1, 2] : [0, 1, 2, 3]).map(img)}</span>}
    </span>
  );
}

/** The choice itself, also used where a new book is made. */
export function Designs({ kind, design, photos, onChoose }: { kind: 'book' | 'album'; design: Design; photos: string[]; onChoose: (d: Design) => void }) {
  const w = useDesignWords(), id = useId();
  return (
    <fieldset className="ds-set"><legend className="ln-hear">{w.title.replace(/[{}]/g, '')}</legend>
      {DESIGNS.map((d) => {
        const [name, line] = w.names[d === 'own' ? (kind === 'book' ? 'ownBook' : 'ownAlbum') : d];
        return <label key={d}><input type="radio" name={id} checked={design === d} onChange={() => onChoose(d)} /><Swatch design={d} photos={photos} /><b>{name}<Sign name="check" size={18} /></b><small>{line}</small></label>;
      })}
    </fieldset>
  );
}

export default function Picker({ forAll, busy, failed, onClose, ...rest }: Parameters<typeof Designs>[0] & { /** The choice is seen by everybody who opens it. */ forAll: boolean; busy: boolean; failed: boolean; onClose: () => void }) {
  const w = useDesignWords(), id = useId();
  return (
    <Dialog labelledBy={id} wide onClose={onClose} closeLabel={w.close}>
      <h2 id={id}><Pen text={w.title} brand={false} /></h2>
      <p>{forAll ? w.book : w.mine}</p>
      <Designs {...rest} />
      {failed && <p className="wrong" role="alert">{forAll ? w.failed : w.failedMine}</p>}
      <div className="dg-acts"><button type="button" className="ln-btn ln-btn-pink" disabled={busy} onClick={onClose}>{busy ? w.saving : w.done}</button></div>
    </Dialog>
  );
}
