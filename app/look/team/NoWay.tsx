'use client';
/** A page somebody may not open. It says whose choice that is and shows the way back; inside a shared workspace this is on purpose. */
import Link from 'next/link';
import { useLanguage } from '@/app/context/LanguageContext';
import { Pen } from '../parts';
import './team.css';

const W = {
  en: { title: 'This door is {closed}', shared: (n: string) => `You are working in the workspace of ${n}. Money, account settings and giving access stay with them.`, other: 'another photographer', role: (r: string) => `Your role here is ${r}, and it does not open this page. The owner of the account can change that.`, owner: 'This page should be open for you, so something is set up wrong. Please write to us.', mine: 'Back to my workspace', stay: 'Stay in this workspace', home: 'Go to my dashboard', none: 'guest' },
  fr: { title: 'Cette porte est {fermée}', shared: (n: string) => `Vous travaillez dans l’espace de ${n}. L’argent, les réglages du compte et les accès restent chez cette personne.`, other: 'un autre photographe', role: (r: string) => `Votre rôle ici est ${r}, et il n’ouvre pas cette page. Le propriétaire du compte peut changer cela.`, owner: 'Cette page devrait s’ouvrir pour vous, quelque chose est mal réglé. Écrivez-nous.', mine: 'Retour à mon espace', stay: 'Rester dans cet espace', home: 'Vers mon tableau de bord', none: 'invité' },
  es: { title: 'Esta puerta está {cerrada}', shared: (n: string) => `Estás trabajando en el espacio de ${n}. El dinero, los ajustes de la cuenta y los accesos quedan con esa persona.`, other: 'otro fotógrafo', role: (r: string) => `Tu papel aquí es ${r}, y no abre esta página. El dueño de la cuenta puede cambiarlo.`, owner: 'Esta página debería abrirse para ti, algo está mal ajustado. Escríbenos.', mine: 'Volver a mi espacio', stay: 'Seguir en este espacio', home: 'Ir a mi panel', none: 'invitado' },
};
export const DOOR_WORDS = W;

export default function NoWay({ shared, ownerName, isOwner, role, toMine }: { shared: boolean; ownerName?: string; isOwner: boolean; role?: string | null; toMine: () => void }) {
  const w = W[useLanguage().language];
  return (
    <main className="ln no-way" data-no-translate=""><div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-192.png" alt="Connekyt" width={64} height={64} /><h1><Pen text={w.title} /></h1><p>{shared ? w.shared(ownerName || w.other) : isOwner ? w.owner : w.role(role || w.none)}</p>
      <div className="ln-acts">{shared ? <><button type="button" className="ln-btn ln-btn-pink" onClick={toMine}>{w.mine}</button><Link className="ln-btn ln-btn-line" href="/user/photographer/dashboard">{w.stay}</Link></> : <Link className="ln-btn ln-btn-pink" href="/">{w.home}</Link>}</div>
    </div></main>
  );
}
