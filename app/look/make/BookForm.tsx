'use client';
/**
 * Making a photobook: choose the photos, then it is bound. The book lies on the table from the first photo on. Which photos may go in, the one
 * photographer of a book, what is free and what costs more, and the sending are those of NewPhotobookModal.
 */
import type { Pb, PickerAlbum, PickerPhoto } from '@/lib/photobooks';
import { Designs } from '../designs/Picker';
import type { Design } from '../designs/designs';
import { Front } from '../designs/Volume';
import { Sign, named } from '../parts';
import Making, { Ask, Band, Few, Pic } from './Making';
import { useMakeWords } from './words';

export type BookFormView = {
  albums: PickerAlbum[] | null; failed: string | null; filters: { key: string; label: string }[]; filter: string; setFilter: (k: string) => void; shown: PickerAlbum[]; current: PickerAlbum | null; open: (a: PickerAlbum) => void; shut: (a: PickerAlbum) => boolean; photos: PickerPhoto[]; loading: boolean;
  picked: { id: string; thumb?: string; albumId: string }[]; press: (i: number, shift: boolean) => void; all: boolean; pressAll: () => void; count: string; terms: string; binding: boolean; bind: (on: boolean) => void;
  name: string; setName: (v: string) => void; design: Design; setDesign: (d: Design) => void; coverId: string | null; setCover: (id: string) => void; event: string | null; linked: boolean; setLinked: (on: boolean) => void; busy: 'create' | 'send' | null; error: string | null; save: (send: boolean) => void; close: () => void;
  say: { none: string; noneLine: string; noPhotos: string; onlyMine: string; selectAll: string; clearAll: string; one: string; create: string; creating: string; send: string; sending: string; like: string; source: (a: PickerAlbum) => string };
};

const Img = ({ src }: { src?: string }) => (src ? <Pic src={src} lazy /> : <i aria-hidden="true" />);

export default function BookForm(v: BookFormView) {
  const words = useMakeWords(), w = words.book, n = v.picked.length, name = named(v.name), cover = v.picked.find((p) => p.id === v.coverId)?.thumb ?? v.picked[0]?.thumb, book = { id: 'new', name: name || w.make, coverImage: cover, mediaCount: n, photos: [] } as unknown as Pb;
  return (
    <Making label={w.make} thing={<div className="mk-wall mk-table">{n ? <span className="mk-book" data-vol={v.design}><Front design={v.design} book={book} line={w.pages(n)} /></span> : <span className="mk-book" data-empty=""><Sign name="book" size={56} /></span>}<p className="mk-label">{n ? <span>{w.pages(n)}</span> : <i />}</p></div>}
      band={<Band src={cover} title={name || w.make} line={n > 0 ? w.pages(n) : ''} />}
      steps={[w.steps.photos, w.steps.bind]} step={v.binding ? 2 : 1} onStep={() => v.bind(false)} back={v.binding ? () => v.bind(false) : undefined} title={v.binding ? w.bind : w.pick} line={v.binding ? w.bindLine : w.pickLine} turn={v.binding ? 'bind' : 'photos'} onClose={v.close} busy={!!v.busy} dirty={n > 0} error={v.error}
      foot={<><p role="status">{!v.binding && <><b>{v.count}</b><small>{v.terms}</small></>}</p>{!v.binding ? <button type="button" className="ln-btn ln-btn-pink" disabled={!n} onClick={() => v.bind(true)}>{words.next}</button> : (
        <><button type="button" className="ln-btn ln-btn-line" disabled={!v.name.trim() || !!v.busy} onClick={() => v.save(false)}>{v.busy === 'create' ? v.say.creating : v.say.create}</button><button type="button" className="ln-btn ln-btn-pink" disabled={!v.name.trim() || !!v.busy} onClick={() => v.save(true)}>{v.busy === 'send' ? v.say.sending : v.say.send}</button></>)}</>}>
      {!v.binding ? <>
        {v.failed ? <p className="mk-tip" role="alert">{v.failed}</p> : v.albums === null ? <p className="mk-tip" role="status">…</p> : !v.albums.length ? <p className="mk-tip"><b>{v.say.none}</b> {v.say.noneLine}</p> : <>
          <div className="ln-chips mk-sift" role="group">{v.filters.map((f) => <button key={f.key} type="button" className="ln-chip" aria-pressed={v.filter === f.key} onClick={() => v.setFilter(f.key)}>{f.label}</button>)}</div>
          <ul className="mk-shelf">{v.shown.map((a) => { const mine = v.picked.filter((p) => p.albumId === a.id).length, no = v.shut(a); return (
            <li key={a.id}><button type="button" disabled={no} aria-pressed={v.current?.id === a.id} onClick={() => v.open(a)}><Img src={a.coverUrl} />{mine > 0 && <em>{mine}</em>}<b>{named(a.title)}</b><small>{no ? v.say.one : v.say.source(a)}</small></button></li>); })}</ul>
          {v.current && <section className="mk-pick"><div><h3>{named(v.current.title)}</h3>{v.photos.length > 0 && <button type="button" className="ln-text" onClick={v.pressAll}>{v.all ? v.say.clearAll : v.say.selectAll}</button>}</div>
            {v.loading ? <p role="status">…</p> : !v.photos.length ? <p className="mk-tip"><b>{v.say.noPhotos}</b> {v.say.onlyMine}</p> : <ul className="mk-lot">{v.photos.map((p, i) => { const at = v.picked.findIndex((x) => x.id === p.id); return (
              <li key={p.id} data-cover={at >= 0 || undefined}><button type="button" aria-pressed={at >= 0} aria-label={p.caption || `${w.steps.photos} ${i + 1}`} onClick={(e) => v.press(i, e.shiftKey)}><Img src={p.thumbUrl} />{at >= 0 && <span>{at + 1}</span>}</button></li>); })}</ul>}
          </section>}
        </>}
      </> : <>
        <Ask name={w.name}><input className="mk-big" value={v.name} maxLength={120} disabled={!!v.busy} placeholder={v.say.like} onChange={(e) => v.setName(e.target.value)} /></Ask>
        <Ask name={w.design} group><div className="ds-in"><Designs kind="book" design={v.design} photos={v.picked.slice(0, 4).flatMap((p) => (p.thumb ? [p.thumb] : []))} onChoose={v.setDesign} /></div></Ask>
        <Ask name={w.cover} group><ul className="mk-lot mk-small">{v.picked.slice(0, 60).map((p, i) => { const on = (v.coverId ?? v.picked[0]?.id) === p.id; return <li key={p.id} data-cover={on || undefined}><button type="button" aria-pressed={on} aria-label={`${w.cover} ${i + 1}`} onClick={() => v.setCover(p.id)}><Img src={p.thumb} /></button></li>; })}</ul></Ask>
        {v.event !== null && <Ask name={w.event} group><Few look="chips" label={w.event} value={v.linked ? 'yes' : 'no'} disabled={!!v.busy} onPick={(x) => v.setLinked(x === 'yes')} options={[{ value: 'yes', label: named(v.event) || w.keep }, { value: 'no', label: w.noEvent }]} /></Ask>}
      </>}
    </Making>
  );
}
