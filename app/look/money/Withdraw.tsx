'use client';
/**
 * Taking money out, drawn as the slip a bank would give you. It only draws: every sum, gate and request is WithdrawModal's. Two-step login,
 * live rates, a saved account and the identity check are asked for in the order the server asks for them.
 */
import { useId, useState, type ReactNode } from 'react';
import OtpInput from '@/app/components/OtpInput';
import { useLanguage } from '@/app/context/LanguageContext';
import { formatCountdown } from '@/app/lib/otp';
import Dialog from '../Dialog';
import { useKitWords } from '../kit';
import { Pen, Shape } from '../parts';
import './money.css';

const en = {
  late: 'Ticket money that waits for its event', off: 'This event was cancelled. The buyers get their money back first.', fromDay: (d: string) => `You can take it out from ${d}`,
  title: 'Withdraw {money}', line: 'From your wallet to your phone or your bank.', have: 'In your wallet', lost: 'Your balance could not be loaded.', again: 'Try again',
  amount: 'How much?', inMoney: 'Show in', all: 'All of it', half: 'Half', from: 'From which part?', to: 'Where should it go?', noTo: 'Tell us first where your money should go.', add: 'Add an account', other: 'Change my accounts', toLost: 'Your accounts could not be loaded. They are safe.', love: 'Give a little of it?', loveLine: 'It helps families with medical bills, school and food for children.', own: (c: string) => `Another amount, in ${c}`, learn: 'What we do with it',
  goOn: 'Continue', next: 'Next we email you a code. Nothing leaves your wallet before you type it.', wait: 'One moment, please', check: 'Checking your account',
  two: 'First, a second {lock}', twoLine: 'Your wallet holds real money, so withdrawing needs two-step login: a code from an app on your phone or from your email. It takes about a minute. Your money stays safe until then.', twoGo: 'Turn it on', later: 'Not now',
  rates: 'No exchange rate right now', ratesLine: 'We need the rate of today to work out your sum, and it did not load. Nothing was sent and your money is untouched.', usd: 'Show in USD',
  code: 'Type the {code}', codeLine: (d: string) => `We sent six digits to ${d}.`, mail: 'your email', slip: 'Your slip', fee: 'Fee', gift: 'Donation', get: 'You receive', resend: 'Send a new code', resendIn: (t: string) => `New code in ${t}`, sending: 'Sending', left: (n: number) => (n === 1 ? 'One try left' : `${n} tries left`), confirm: 'Withdraw now', checking: 'Checking', back: 'Back',
  done: 'It is on its {way}', doneLine: 'The sum is set aside in your wallet. Our team looks at every withdrawal before it is paid out, and we tell you as soon as it is sent.', ok: 'Done',
  kyc: 'First, show it is {you}', kycLine: 'We check who you are once, so that nobody else can take your money.', kycGo: 'Check my identity', no: 'It did not work', close: 'Close',
};
type Words = typeof en;
const fr: Words = {
  late: 'L’argent des billets qui attend son événement', off: 'Cet événement a été annulé. Les acheteurs sont remboursés d’abord.', fromDay: (d) => `Vous pourrez le retirer à partir du ${d}`,
  title: 'Retirer de l’{argent}', line: 'De votre portefeuille à votre téléphone ou votre banque.', have: 'Dans votre portefeuille', lost: 'Votre solde n’a pas pu être chargé.', again: 'Réessayer',
  amount: 'Combien ?', inMoney: 'Afficher en', all: 'Tout', half: 'La moitié', from: 'De quelle partie ?', to: 'Où l’envoyer ?', noTo: 'Dites-nous d’abord où envoyer votre argent.', add: 'Ajouter un compte', other: 'Changer mes comptes', toLost: 'Vos comptes n’ont pas pu être chargés. Ils sont en sécurité.', love: 'En donner un peu ?', loveLine: 'Cela aide des familles pour les soins, l’école et la nourriture des enfants.', own: (c) => `Un autre montant, en ${c}`, learn: 'Ce que nous en faisons',
  goOn: 'Continuer', next: 'Nous vous envoyons ensuite un code par e-mail. Rien ne quitte votre portefeuille avant que vous l’ayez saisi.', wait: 'Un instant', check: 'Vérification de votre compte',
  two: 'D’abord, un second {verrou}', twoLine: 'Votre portefeuille contient de l’argent réel. Pour retirer, il faut la connexion en deux étapes : un code d’une application ou de votre e-mail. Cela prend une minute. Votre argent reste en sécurité.', twoGo: 'L’activer', later: 'Pas maintenant',
  rates: 'Pas de taux de change pour le moment', ratesLine: 'Il nous faut le taux du jour pour calculer votre somme, et il ne s’est pas chargé. Rien n’a été envoyé, votre argent n’a pas bougé.', usd: 'Afficher en USD',
  code: 'Saisissez le {code}', codeLine: (d) => `Nous avons envoyé six chiffres à ${d}.`, mail: 'votre e-mail', slip: 'Votre bordereau', fee: 'Frais', gift: 'Don', get: 'Vous recevez', resend: 'Envoyer un nouveau code', resendIn: (t) => `Nouveau code dans ${t}`, sending: 'Envoi', left: (n) => (n === 1 ? 'Encore un essai' : `Encore ${n} essais`), confirm: 'Retirer maintenant', checking: 'Vérification', back: 'Retour',
  done: 'C’est en {route}', doneLine: 'La somme est mise de côté dans votre portefeuille. Notre équipe regarde chaque retrait avant de le payer, et nous vous prévenons dès qu’il est envoyé.', ok: 'Terminé',
  kyc: 'D’abord, montrez que c’est {vous}', kycLine: 'Nous vérifions une fois qui vous êtes, pour que personne d’autre ne prenne votre argent.', kycGo: 'Vérifier mon identité', no: 'Cela n’a pas marché', close: 'Fermer',
};
const es: Words = {
  late: 'Dinero de entradas que espera su evento', off: 'Este evento se canceló. Primero se devuelve el dinero a los compradores.', fromDay: (d) => `Podrás retirarlo desde el ${d}`,
  title: 'Retirar {dinero}', line: 'De tu billetera a tu teléfono o a tu banco.', have: 'En tu billetera', lost: 'No se pudo cargar tu saldo.', again: 'Intentar de nuevo',
  amount: '¿Cuánto?', inMoney: 'Mostrar en', all: 'Todo', half: 'La mitad', from: '¿De qué parte?', to: '¿Adónde lo enviamos?', noTo: 'Primero dinos adónde debe ir tu dinero.', add: 'Añadir una cuenta', other: 'Cambiar mis cuentas', toLost: 'No se pudieron cargar tus cuentas. Están a salvo.', love: '¿Dar un poco?', loveLine: 'Ayuda a familias con gastos médicos, escuela y comida para los niños.', own: (c) => `Otra cantidad, en ${c}`, learn: 'Qué hacemos con ello',
  goOn: 'Continuar', next: 'Después te enviamos un código por correo. Nada sale de tu billetera hasta que lo escribas.', wait: 'Un momento', check: 'Comprobando tu cuenta',
  two: 'Primero, un segundo {candado}', twoLine: 'Tu billetera guarda dinero real, por eso para retirar hace falta el acceso en dos pasos: un código de una aplicación o de tu correo. Lleva un minuto. Tu dinero sigue a salvo.', twoGo: 'Activarlo', later: 'Ahora no',
  rates: 'Sin tipo de cambio ahora', ratesLine: 'Necesitamos el cambio de hoy para calcular tu suma y no se cargó. No se envió nada y tu dinero sigue igual.', usd: 'Mostrar en USD',
  code: 'Escribe el {código}', codeLine: (d) => `Enviamos seis cifras a ${d}.`, mail: 'tu correo', slip: 'Tu comprobante', fee: 'Comisión', gift: 'Donación', get: 'Recibes', resend: 'Enviar otro código', resendIn: (t) => `Otro código en ${t}`, sending: 'Enviando', left: (n) => (n === 1 ? 'Queda un intento' : `Quedan ${n} intentos`), confirm: 'Retirar ahora', checking: 'Comprobando', back: 'Atrás',
  done: 'Ya está en {camino}', doneLine: 'La suma queda apartada en tu billetera. Nuestro equipo mira cada retiro antes de pagarlo y te avisamos en cuanto se envíe.', ok: 'Listo',
  kyc: 'Primero, demuestra que eres {tú}', kycLine: 'Comprobamos una vez quién eres, para que nadie más se lleve tu dinero.', kycGo: 'Comprobar mi identidad', no: 'No funcionó', close: 'Cerrar',
};
export const WITHDRAW_WORDS = { en, fr, es };

export type WithdrawView = {
  step: 'form' | 'verification' | 'processing' | 'success' | 'failed'; twoFactorOn: boolean | null; ratesReady: boolean; error: string; kycRequired: boolean; close: () => void; retry: () => void; reload: () => void; openKyc: () => void; kyc: ReactNode;
  total: string; balanceFailed: boolean; money: { code: string; list: string[]; set: (c: string) => void };
  amount: string; setAmount: (v: string) => void; share: (part: number) => string; empty: boolean; amountError: string;
  waiting?: { id: string; event: string; sum: string; from: string | null; cancelled: boolean }[];
  sources: { source: string; label: string; shown: string; off: boolean }[]; source?: string; setSource: (s: string) => void;
  accounts: { id: string; type: 'mtn' | 'airtel' | 'bank'; label: string; accountNumber: string; accountName: string }[]; account: string; setAccount: (id: string) => void; accountsLoading: boolean; accountsFailed: boolean; prefs: string; security: string;
  gifts: { value: string; shown: string }[]; gift: string; setGift: (v: string) => void; ownGift: string; setOwnGift: (v: string) => void;
  ready: boolean; busy: boolean; go: () => void;
  slip: { amount: string; fee: string | null; feeNote: string; gift: string | null; get: string } | null; sentTo: string; asksCode: boolean; code: string; setCode: (c: string) => void; verify: (c?: string) => void; verifying: boolean; locked: number; shake: number; codeError: string; triesLeft: number; back: () => void; resend: () => void; resendIn: number; resending: boolean;
};

export default function Withdraw(p: WithdrawView) {
  const { t, language } = useLanguage(), w = WITHDRAW_WORDS[language], id = useId(), k = useKitWords(), [love, setLove] = useState(false), form = p.step === 'form';
  const face = p.step !== 'form' ? p.step : p.twoFactorOn === null ? 'check' : !p.twoFactorOn ? 'two' : !p.ratesReady ? 'rates' : 'form';
  const head = { form: w.title, check: w.check, two: w.two, rates: w.rates, verification: w.code, processing: w.wait, success: w.done, failed: p.kycRequired ? w.kyc : w.no }[face];
  return (
    <div className="ln" data-no-translate="">
      <Dialog labelledBy={id} wide onClose={p.close} busy={p.step === 'processing' || p.verifying} closeLabel={k.close}>
        <h2 id={id}><Pen text={head} brand={false} /></h2>
        {face === 'check' && <div role="status" className="wd-wait"><Shape h={92} /><Shape h={48} /><Shape h={48} /></div>}
        {face === 'two' && <><p>{w.twoLine}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" onClick={p.close}>{w.later}</button><a className="ln-btn ln-btn-pink" href={p.security}>{w.twoGo}</a></div></>}
        {face === 'rates' && <div role="alert"><p>{w.ratesLine}</p><div className="dg-acts">{p.money.code !== 'USD' && <button type="button" className="ln-btn ln-btn-line" onClick={() => p.money.set('USD')}>{w.usd}</button>}<button type="button" className="ln-btn ln-btn-navy" onClick={p.close}>{w.close}</button></div></div>}
        {face === 'form' && form && (
          <form onSubmit={(e) => { e.preventDefault(); if (p.ready && !p.busy) p.go(); }}>
            <div className="wd-have"><p>{w.have}{p.balanceFailed ? <b>{w.lost} <button type="button" className="ln-text" onClick={p.reload}>{w.again}</button></b> : <strong>{p.total}</strong>}</p>
              <label className="kt-pick"><span className="ln-hear">{w.inMoney}</span><select value={p.money.code} onChange={(e) => p.money.set(e.target.value)}>{p.money.list.map((c) => <option key={c}>{c}</option>)}</select></label></div>
            {!!p.waiting?.length && <div className="wd-late"><b>{w.late}</b><ul>{p.waiting.map((x) => <li key={x.id}><span>{x.event}<small>{x.cancelled ? w.off : x.from ? w.fromDay(new Date(x.from).toLocaleDateString(language, { day: 'numeric', month: 'long' })) : ''}</small></span><b>{x.sum}</b></li>)}</ul></div>}
            {p.sources.length > 1 && <fieldset className="wd-pick"><legend>{w.from}</legend>{p.sources.map((s) => <label key={s.source} data-off={s.off || undefined}><input type="radio" name={`${id}f`} checked={p.source === s.source} disabled={s.off} onChange={() => p.setSource(s.source)} /><span><b>{t(s.label)}</b><small>{s.shown}</small></span></label>)}</fieldset>}
            <label className="fld wd-sum">{w.amount}<span><i>{p.money.code}</i><input inputMode="decimal" autoComplete="off" placeholder="0" value={p.amount} onChange={(e) => p.setAmount(e.target.value)} aria-invalid={!!p.amountError} aria-describedby={p.amountError ? `${id}e` : undefined} /></span></label>
            <div className="ln-chips wd-part"><button type="button" className="ln-chip" disabled={p.empty} aria-pressed={!p.empty && p.amount === p.share(0.5)} onClick={() => p.setAmount(p.share(0.5))}>{w.half}</button><button type="button" className="ln-chip" disabled={p.empty} aria-pressed={!p.empty && p.amount === p.share(1)} onClick={() => p.setAmount(p.share(1))}>{w.all}</button></div>
            {p.amountError && <p className="wrong" id={`${id}e`} role="alert">{t(p.amountError)}</p>}
            <fieldset className="wd-pick"><legend>{w.to}</legend>
              {p.accountsLoading ? <Shape h={62} /> : p.accountsFailed ? <p className="wrong" role="alert">{w.toLost} <button type="button" className="ln-text" onClick={p.reload}>{w.again}</button></p>
                : p.accounts.map((a) => <label key={a.id}><input type="radio" name={`${id}t`} checked={p.account === a.id} onChange={() => p.setAccount(a.id)} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {a.type === 'bank' ? <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" /></svg> : <img src={a.type === 'mtn' ? '/pay/momo.webp' : '/pay/airtel.svg'} alt="" width={38} height={38} />}<span><b>{a.label}</b><small>{a.accountNumber}, {a.accountName}</small></span></label>)}
              {!p.accountsLoading && !p.accountsFailed && (p.accounts.length ? <a className="ln-text" href={p.prefs}>{w.other}</a> : <div className="wd-none"><p>{w.noTo}</p><a className="ln-btn ln-btn-navy" href={`${p.prefs}&action=add-method`}>{w.add}</a></div>)}
            </fieldset>
            <details className="wd-love" open={love} onToggle={(e) => setLove(e.currentTarget.open)}><summary>{w.love}</summary><p>{w.loveLine} <a className="ln-text" href={`${process.env.NEXT_PUBLIC_LANDING_URL ?? ''}/user/donations`} target="_blank" rel="noopener noreferrer">{w.learn}</a></p>
              <div className="ln-chips">{p.gifts.map((g) => <button key={g.value} type="button" className="ln-chip" aria-pressed={p.gift === g.value} onClick={() => p.setGift(p.gift === g.value ? '' : g.value)}>{g.shown}</button>)}</div>
              <label className="fld">{w.own(p.money.code)}<input inputMode="decimal" autoComplete="off" value={p.gift === 'custom' ? p.ownGift : ''} onChange={(e) => p.setOwnGift(e.target.value)} /></label></details>
            <p className="ln-fine">{w.next}</p>
            <div className="dg-acts"><button type="submit" className="ln-btn ln-btn-pink" disabled={!p.ready || p.busy}>{w.goOn}</button></div>
          </form>
        )}
        {face === 'verification' && (
          <><p>{w.codeLine(p.sentTo || w.mail)}</p>
            {p.slip && <div className="wd-slip"><b>{w.slip}</b><dl><div><dt>{t('Amount')}</dt><dd>{p.slip.amount}</dd></div>{p.slip.fee && <div><dt>{w.fee} <small>{p.slip.feeNote}</small></dt><dd>−{p.slip.fee}</dd></div>}{p.slip.gift && <div><dt>{w.gift}</dt><dd>−{p.slip.gift}</dd></div>}<div><dt>{w.get}</dt><dd>{p.slip.get}</dd></div></dl></div>}
            {p.asksCode && <><OtpInput id="withdraw-otp" value={p.code} onChange={p.setCode} onComplete={(c) => p.verify(c)} busy={p.verifying} disabled={p.locked > 0} shakeKey={p.shake} label={w.code.replace(/[{}]/g, '')} accent="var(--navy)" colors={{ border: 'var(--edge)', bg: 'var(--page)', text: 'var(--ink)', muted: 'var(--soft)' }} />
              <p className="wd-new">{p.resendIn > 0 ? w.resendIn(formatCountdown(p.resendIn)) : <button type="button" className="ln-text" disabled={p.resending} onClick={p.resend}>{p.resending ? w.sending : w.resend}</button>}</p></>}
            {p.codeError && <p className="wrong" role="alert">{t(p.codeError)} {p.triesLeft < 3 && w.left(p.triesLeft)}</p>}
            <div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" disabled={p.verifying} onClick={p.back}>{w.back}</button><button type="button" className="ln-btn ln-btn-pink" disabled={p.verifying || p.locked > 0} onClick={() => p.verify()}>{p.verifying ? w.checking : w.confirm}</button></div></>
        )}
        {face === 'processing' && <div role="status" className="wd-wait"><p>{w.next}</p><Shape h={92} /></div>}
        {face === 'success' && <div role="status"><p>{w.doneLine}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-pink" onClick={p.close}>{w.ok}</button></div></div>}
        {face === 'failed' && <div role="alert"><p>{p.kycRequired ? w.kycLine : t(p.error)}</p><div className="dg-acts"><button type="button" className="ln-btn ln-btn-line" onClick={p.close}>{w.close}</button>{p.kycRequired ? <button type="button" className="ln-btn ln-btn-pink" onClick={p.openKyc}>{w.kycGo}</button> : <button type="button" className="ln-btn ln-btn-pink" onClick={p.retry}>{w.again}</button>}</div></div>}
      </Dialog>
      <div data-translate="">{p.kyc}</div>
    </div>
  );
}
