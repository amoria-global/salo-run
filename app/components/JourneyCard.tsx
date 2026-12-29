'use client';
import { useLanguage } from '@/app/context/LanguageContext';
import { normalizeImageUrl } from '@/lib/api';
import { getLandingUrl } from '@/lib/urls';
import { journeyOf, type Need, type Stage } from '@/app/lib/journey';
import './journey.css';

type Who = (NonNullable<Parameters<typeof journeyOf>[0]> & { firstName?: string; lastName?: string; preferredUsername?: string | null }) | null;
type Words = { at: Record<Exclude<Stage, 'SHOWN'>, [string, string, string]>; needs: Record<Need, string>; asked: string };
/** The same words as in the studio on connekyt.com and in the app. */
const W: Record<string, Words> = {
  en: { at: { UNFINISHED: ['Your print is *waiting*', 'A few taps are missing before our team can look at it.', 'Finish it'], WAITING: ['It hangs up to *dry*', 'Our team looks at your profile. We write to you as soon as clients can find you.', 'See or change it'], CHANGES: ['One more *try*', 'The team asked for a change. Everything else is kept.', 'Change it'], HIDDEN: ['Clients cannot *see you* now', 'You are accepted, but something your page needs is missing.', 'Add it'] }, needs: { PHOTO: 'A photo of you', PLACE: 'Where you work', SPECIALTY: 'What you shoot', WORK: 'One photo of your work' }, asked: 'The team wrote' },
  fr: { at: { UNFINISHED: ['Votre tirage *attend*', 'Il manque quelques gestes avant que notre équipe puisse le regarder.', 'Terminer'], WAITING: ['Il *sèche*', 'Notre équipe regarde votre profil. Nous vous écrivons dès que les clients peuvent vous trouver.', 'Voir ou changer'], CHANGES: ['Encore un *essai*', 'L’équipe a demandé un changement. Le reste est gardé.', 'Changer'], HIDDEN: ['Les clients ne *vous voient* pas', 'Votre profil est accepté, mais il manque quelque chose à votre page.', 'Ajouter'] }, needs: { PHOTO: 'Une photo de vous', PLACE: 'Où vous travaillez', SPECIALTY: 'Ce que vous photographiez', WORK: 'Une photo de votre travail' }, asked: 'L’équipe a écrit' },
  es: { at: { UNFINISHED: ['Tu copia te *espera*', 'Faltan unos toques para que nuestro equipo la mire.', 'Terminar'], WAITING: ['Se está *secando*', 'Nuestro equipo mira tu perfil. Te escribimos en cuanto los clientes puedan encontrarte.', 'Ver o cambiar'], CHANGES: ['Un *intento* más', 'El equipo pidió un cambio. Lo demás se conserva.', 'Cambiar'], HIDDEN: ['Los clientes no *te ven* ahora', 'Tu perfil está aceptado, pero falta algo en tu página.', 'Añadir'] }, needs: { PHOTO: 'Una foto tuya', PLACE: 'Dónde trabajas', SPECIALTY: 'Qué fotografías', WORK: 'Una foto de tu trabajo' }, asked: 'El equipo escribió' },
};

/** Where the photographer stands, with their own print beside it and the one thing to do. A public photographer sees nothing: all is well. */
export default function JourneyCard({ user }: { user: Who }) {
  const { language } = useLanguage() as { language?: string }, j = journeyOf(user), w = W[(language ?? 'en').slice(0, 2)] ?? W.en;
  if (!j || j.stage === 'SHOWN') return null;
  const [title, line, button] = w.at[j.stage], name = (user?.preferredUsername || `${user?.firstName ?? ''} ${user?.lastName ?? ''}`).trim(), work = normalizeImageUrl(user?.projects?.find((p) => p.projectImage?.trim())?.projectImage);
  return (
    <section className="jy" data-stage={j.stage} aria-label={title.replace(/\*/g, '')} data-no-translate="">
      <figure aria-hidden="true">
        <span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {user?.profilePicture && <img src={user.profilePicture} alt="" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {work && <img src={work} alt="" />}
        </span>
        <figcaption>{name}</figcaption>
      </figure>
      <div>
        <h2>{title.split(/(\*[^*]+\*)/).map((x, i) => (x[0] === '*' ? <em key={i}>{x.slice(1, -1)}</em> : x))}</h2>
        <p>{line}</p>
        {j.stage === 'CHANGES' && j.comment && <blockquote><b>{w.asked}</b>{j.comment}</blockquote>}
        {j.stage !== 'WAITING' && j.needs.length > 0 && <ul>{j.needs.map((n) => <li key={n}>{w.needs[n]}</li>)}</ul>}
        <a href={`${getLandingUrl()}/user/studio`}>{button}</a>
      </div>
    </section>
  );
}
