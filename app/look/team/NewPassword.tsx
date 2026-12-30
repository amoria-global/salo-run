'use client';
/** The first own password of somebody who was invited. What it needs is ticked off while they type, so nothing is refused afterwards. */
import { useState } from 'react';
import { useLanguage } from '@/app/context/LanguageContext';
import { Pen, Sign } from '../parts';
import './team.css';

const W = {
  en: { title: 'Choose your own {password}', line: 'You came in with a short-lived password from your invitation. From now on only you know it.', email: 'Email', pass: 'New password', again: 'The same password once more', show: 'Show the passwords', needs: ['8 characters or more', 'a letter', 'a number', 'one of @!#$%^&*=+', 'both are the same'], save: 'Save and go in', saving: 'Saving' },
  fr: { title: 'Choisissez votre {mot de passe}', line: 'Votre invitation contenait un mot de passe provisoire. Choisissez le vôtre, personne d’autre ne le connaîtra.', email: 'E-mail', pass: 'Nouveau mot de passe', again: 'Le même mot de passe encore une fois', show: 'Afficher les mots de passe', needs: ['8 caractères ou plus', 'une lettre', 'un chiffre', 'un signe parmi @!#$%^&*=+', 'les deux sont identiques'], save: 'Enregistrer et entrer', saving: 'Un instant' },
  es: { title: 'Elige tu propia {contraseña}', line: 'Entraste con la contraseña temporal de tu invitación. Desde ahora solo tú la conoces.', email: 'Correo', pass: 'Contraseña nueva', again: 'La misma contraseña otra vez', show: 'Mostrar las contraseñas', needs: ['8 caracteres o más', 'una letra', 'un número', 'uno de @!#$%^&*=+', 'las dos son iguales'], save: 'Guardar y entrar', saving: 'Un momento' },
};
export const PASSWORD_WORDS = W;
export const passwordHas = (p: string, again: string): boolean[] => [p.length >= 8, /[A-Za-z]/.test(p), /\d/.test(p), /[@!#$%^&*=+]/.test(p), !!p && p === again];

export default function NewPassword({ email, password, confirm, setPassword, setConfirm, busy, error, onSubmit }: { email: string; password: string; confirm: string; setPassword: (v: string) => void; setConfirm: (v: string) => void; busy: boolean; error: string | null; onSubmit: (e: React.FormEvent) => void }) {
  const w = W[useLanguage().language], [seen, setSeen] = useState(false), has = passwordHas(password, confirm), kind = seen ? 'text' : 'password';
  return (
    <main className="ln no-way" data-no-translate=""><form onSubmit={onSubmit} className="np">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-192.png" alt="Connekyt" width={64} height={64} /><h1><Pen text={w.title} /></h1><p>{w.line}</p>
      <label className="fld">{w.email}<input type="email" value={email} readOnly autoComplete="username" /></label>
      <label className="fld">{w.pass}<input type={kind} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" aria-describedby="np-needs" autoFocus /></label>
      <label className="fld">{w.again}<input type={kind} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" /></label>
      <label className="np-show"><input type="checkbox" checked={seen} onChange={(e) => setSeen(e.target.checked)} />{w.show}</label>
      <ul id="np-needs" className="np-needs">{w.needs.map((n, i) => <li key={n} data-on={has[i] || undefined}><Sign name={has[i] ? 'check' : 'right'} size={18} />{n}</li>)}</ul>
      {error && <p className="wrong" role="alert">{error}</p>}
      <button type="submit" className="ln-btn ln-btn-pink" disabled={busy || !has.every(Boolean)}>{busy ? w.saving : w.save}</button>
    </form></main>
  );
}
