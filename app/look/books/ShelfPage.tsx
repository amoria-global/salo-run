'use client';
/** All photobooks: the finished ones on the shelf, the others on the workbench. Search, filters, both sides of a photographer and the three steps to a new book are as before. */
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { pbCopy, type CopyKey } from '@/lib/photobookCopy';
import { bucketCounts, filterBooks, listMine, listReceived, type FilterKey, type Pb, type Shelf as Side } from '@/lib/photobooks';
import { useAsk } from '../ask';
import { Missing, Pen, Shape, Sign } from '../parts';
import type { Role } from '../rooms';
import { bodyOf } from './pages';
import Shelf, { Bench, bookHref } from './Shelf';
import { useBookWords } from './words';
import './shelf.css';

const NewPhotobookModal = dynamic(() => import('@/app/components/events/NewPhotobookModal'), { ssr: false });
const PhotobooksHelp = dynamic(() => import('@/app/components/photobooks/PhotobooksHelp'), { ssr: false });
const FILTERS: [FilterKey, CopyKey][] = [['all', 'f_all'], ['needs', 'f_needs'], ['progress', 'f_progress'], ['done', 'f_done']];

export default function ShelfPage({ role }: { role: Role }) {
  const w = useBookWords(), { language } = useLanguage(), router = useRouter(), photographer = role === 'photographer', params = useSearchParams();
  const [side, setSide] = useState<Side>(photographer && params?.get('received') === '1' ? 'received' : 'mine'), [filter, setFilter] = useState<FilterKey>('all'), [word, setWord] = useState(''), [making, setMaking] = useState(false);
  const [mine, askMine] = useAsk<Pb[]>(`books:${role}`, () => listMine(role)), [got, askGot] = useAsk<Pb[]>(photographer ? 'books:received' : null, listReceived);
  const answer = side === 'received' ? got : mine, books = answer.state === 'here' ? answer.data : [], counts = bucketCounts(books, side), list = filterBooks(books, side, filter, word), up = list.filter((b) => bodyOf(b) !== 'bench'), bench = list.filter((b) => bodyOf(b) === 'bench');
  const n = (a: typeof mine) => (a.state === 'here' ? a.data.length : 0);

  return (
    <main className="ln sp" data-no-translate="">
      <div className="ln-in">
        <header className="sp-top"><div><h1><Pen text={w.shelfTitle} /></h1><p>{w.shelfLine}</p></div><button type="button" className="ln-btn ln-btn-pink" onClick={() => setMaking(true)}>{w.make}</button></header>
        {photographer && <div className="ln-chips sp-sides" role="group">{(['mine', 'received'] as const).map((k) => <button key={k} type="button" className="ln-chip" aria-pressed={side === k} onClick={() => { setSide(k); setFilter('all'); }}>{k === 'mine' ? w.mine : w.got} {n(k === 'mine' ? mine : got)}</button>)}</div>}
        {books.length > 0 && (
          <div className="sp-find"><label><Sign name="search" size={19} /><span className="ln-hear">{w.find}</span><input type="search" value={word} onChange={(e) => setWord(e.target.value)} placeholder={w.find} /></label>
            <div className="ln-chips" role="group">{FILTERS.map(([k, label]) => <button key={k} type="button" className="ln-chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{pbCopy(language, label)} {counts[k]}</button>)}</div></div>
        )}
        {answer.state === 'loading' ? <div role="status"><Shape h={262} /><br /><Shape h={180} /></div> : answer.state === 'missing' ? <Missing say={w.missing} again={w.again} onAgain={() => { askMine(); askGot(); }} />
          : !books.length ? <div className="sp-empty"><ul className="shelf" aria-hidden="true" /><h2><Pen text={side === 'received' ? w.gotNone : w.none} brand={false} /></h2><p>{side === 'received' ? w.gotNoneLine : w.noneLine}</p>{side === 'mine' && <button type="button" className="ln-btn ln-btn-pink" onClick={() => setMaking(true)}>{w.make}</button>}</div>
            : !list.length ? <div className="ln-blank"><b>{w.noMatch}</b><span>{w.noMatchLine}</span></div> : (
              <>
                {up.length > 0 && <section aria-labelledby="sp-up"><h2 id="sp-up" className="sp-h">{w.ready}</h2><Shelf books={up} role={role} side={side} /></section>}
                {bench.length > 0 && <section aria-labelledby="sp-bench"><h2 id="sp-bench" className="sp-h">{w.bench}</h2><Bench books={bench} role={role} side={side} /></section>}
              </>
            )}
        <div className="sp-help"><PhotobooksHelp /></div>
      </div>
      {making && <NewPhotobookModal onClose={() => setMaking(false)} onCreated={(id) => { setMaking(false); router.push(bookHref(role, id, false)); }} />}
    </main>
  );
}
