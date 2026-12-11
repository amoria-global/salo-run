'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { greetingKey } from './homeData';

/**
 * The welcome line. Warm variants for each part of the day take turns every five seconds, each rising in softly, as on the staff
 * dashboards. The first of each list is the plain greeting: it is what the server renders, what a screen reader announces, and
 * all that anyone who asks for less motion ever sees.
 */
const SETS: Record<ReturnType<typeof greetingKey>, string[]> = {
  'Good morning': ['Good morning', 'Rise and shine', 'Beautiful morning', 'Lovely morning', 'Wonderful morning', 'Great morning', 'Happy morning', 'Blessed morning'],
  'Good afternoon': ['Good afternoon', 'Lovely afternoon', 'Beautiful afternoon', 'Wonderful afternoon', 'Great afternoon', 'Happy afternoon', 'Blessed afternoon', 'Amazing afternoon'],
  'Good evening': ['Good evening', 'Lovely evening', 'Beautiful evening', 'Wonderful evening', 'Great evening', 'Happy evening', 'Peaceful evening', 'Relaxing evening'],
  'Good night': ['Good night', 'Peaceful night', 'Lovely night', 'Beautiful night', 'Wonderful night', 'Quiet night', 'Restful night', 'Starry night'],
};

export default function Greeting({ name }: { name: string }) {
  const { t } = useLanguage();
  const [part, setPart] = useState(() => greetingKey(new Date().getHours()));
  const [i, setI] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const swap = reduce ? 0 : window.setInterval(() => setI((n) => n + 1), 5000);
    // the part of the day can change while the page stays open
    const clock = window.setInterval(() => {
      const p = greetingKey(new Date().getHours());
      setPart((cur) => { if (cur !== p) setI(0); return p; });
    }, 60000);
    return () => { if (swap) window.clearInterval(swap); window.clearInterval(clock); };
  }, []);
  const set = SETS[part];
  const text = set[i % set.length];
  const tail = name ? ', ' : '';
  return (
    <>
      <span className="sr-only">{t(set[0])}{tail}{name}</span>
      <span aria-hidden="true">
        <span key={text} className="gh-swap">{t(text)}{tail}<span className="gh-name">{name}</span></span>
      </span>
    </>
  );
}
