'use client';
/** The poster of an event as it hangs on the wall while somebody writes it. What is not known yet stands there as faint lines. */
import { useLanguage } from '@/app/context/LanguageContext';

export type PosterView = { src?: string; title: string; day: string; time: string; place: string; kind?: string; tags?: string[]; by?: string; price?: string };

export default function Poster({ src, title, day, time, place, kind, tags = [], by, price }: PosterView) {
  const { language } = useLanguage(), d = /^\d{4}-\d{2}-\d{2}/.test(day) ? new Date(`${day.slice(0, 10)}T12:00`) : null;
  return (
    <div className="mk-wall"><div className="mk-poster">
      <div className="mk-poster-pic" data-empty={!src || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img key={src.slice(-40)} src={src} alt="" />}
        {d && <span key={day} className="mk-poster-day"><b>{d.getDate()}</b>{d.toLocaleDateString(language, { month: 'short' })}</span>}
        {price && <span key={price} className="mk-poster-price">{price}</span>}
      </div>
      <div className="mk-poster-say">
        {kind && <small>{kind}</small>}
        {title ? <b style={{ fontSize: title.length > 42 ? 21 : title.length > 24 ? 26 : 32 }}>{title}</b> : <><i /><i style={{ width: '58%' }} /></>}
        {d || time ? <p>{[d?.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' }), time].filter(Boolean).join(', ')}</p> : <i data-thin="" />}
        {place ? <p key={place}>{place}</p> : <i data-thin="" style={{ width: '44%' }} />}
        {by && <p key={by} className="mk-poster-by">{by}</p>}
        {tags.length > 0 && <p className="mk-poster-tags">{tags.slice(0, 4).map((x) => `#${x.replace(/\s+/g, '')}`).join(' ')}</p>}
      </div>
    </div></div>
  );
}
