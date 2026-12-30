/**
 * Sentences of the planning window that carry numbers. Each is a pattern with its French and Spanish form; {1}, {2} are the parts found, and
 * {t1} is a part that is itself a word to translate. A line of several of them, joined by dots, is taken apart first.
 */
const UNIT = { fr: { second: 'seconde', minute: 'minute', hour: 'heure' }, es: { second: 'segundo', minute: 'minuto', hour: 'hora' } } as Record<'fr' | 'es', Record<string, string>>;
type Phrase = [find: RegExp, fr: string, es: string];
const P: Phrase[] = [
  [/^(\d+(?:\.\d+)?) hrs?$/, '{1} h', '{1} h'], [/^(\d+) hours?$/, '{1} heures', '{1} horas'], [/^(\d+) days?$/, '{1} jours', '{1} días'], [/^(\d+) days? delivery$/, 'livraison en {1} jours', 'entrega en {1} días'],
  [/^(\d+)-hour (.+)$/, '{t2}, {1} heures', '{t2}, {1} horas'], [/^(\d+) (?:edited )?photos?$/, '{1} photos', '{1} fotos'], [/^(\d+) edited photos \((.+?)h coverage\)$/, '{1} photos retouchées ({2} h sur place)', '{1} fotos editadas ({2} h de cobertura)'],
  [/^(\d+) short videos? \((.+)\)$/, '{1} vidéos courtes ({2})', '{1} vídeos cortos ({2})'], [/^(\d+) long videos? \((.+)\)$/, '{1} vidéo longue ({2})', '{1} vídeo largo ({2})'], [/^Video coverage \((\d+) short \+ (\d+) full-length\)$/, 'Vidéos ({1} courtes et {2} longue)', 'Vídeos ({1} cortos y {2} largo)'],
  [/^(\d+) (A\d|.+?) photo books? \((\d+) photos\)$/, '{1} livre photo {2} ({3} photos)', '{1} fotolibro {2} ({3} fotos)'], [/^(\d+) Photo book\(s\) \((.+) · (\d+) photos\)$/, '{1} livre photo ({2}, {3} photos)', '{1} fotolibro ({2}, {3} fotos)'],
  [/^(\d+) Photo album\(s\) \((.+)\)$/, '{1} album photo ({2})', '{1} álbum de fotos ({2})'], [/^(\d+) Wall portrait\(s\) \((.+)\)$/, '{1} portraits muraux ({2})', '{1} retratos de pared ({2})'], [/^(\d+) framed portraits? \((.+?)\)(?: \((.+)\))?$/, '{1} portraits encadrés ({2})', '{1} retratos enmarcados ({2})'],
  [/^Estimated from our price guide in (\w+)$/, 'Estimé d’après nos prix habituels en {1}', 'Calculado con nuestros precios habituales en {1}'], [/^Price guide \((\w+): (.+)\)$/, 'Prix habituel ({1} : {2})', 'Precio habitual ({1}: {2})'],
  [/^Digital delivery: (\d+) days$/, 'Photos en ligne en {1} jours', 'Fotos en línea en {1} días'], [/^Digital delivery: (\d+) days \(priority\)$/, 'Photos en ligne en {1} jours, en priorité', 'Fotos en línea en {1} días, con prioridad'], [/^(\w{3}) ([\d,]+) above your maximum$/, '{1} {2} au-dessus de votre maximum', '{1} {2} por encima de tu máximo'],
  [/^Up to ([\d,]+) (\w{3})$/, 'Jusqu’à {1} {2}', 'Hasta {1} {2}'], [/^([\d,]+)\+ (\w{3})$/, 'Plus de {1} {2}', 'Más de {1} {2}'], [/^Within (\d+) days after the event$/, 'En {1} jours après l’événement', '{1} días después del evento'], [/^Within (\d+) hours after the event$/, 'En {1} heures après l’événement', '{1} horas después del evento'],
  [/^(\d+) × (\d+) seconds$/, '{1} × {2} secondes', '{1} × {2} segundos'], [/^Type to search in (\w+) \(e\.g\. (.+)\)$/, 'Cherchez à {1}, par exemple {2}', 'Busca en {1}, por ejemplo {2}'],
  // Error messages that say how long to wait, or how many tries are left.
  [/^Check it and try again\. (\d+) tr(?:y|ies) left\.$/, 'Vérifiez-le et réessayez. Encore {1} essais.', 'Revísalo e inténtalo otra vez. Quedan {1} intentos.'], [/^For your security, start again in (\d+) (second|minute|hour)s?\.$/, 'Pour votre sécurité, recommencez dans {1} {u2}.', 'Por tu seguridad, empieza otra vez en {1} {u2}.'],
  [/^You asked for a few codes in a row\. Try again in (\d+) (second|minute|hour)s?\.$/, 'Vous avez demandé plusieurs codes de suite. Réessayez dans {1} {u2}.', 'Pediste varios códigos seguidos. Inténtalo en {1} {u2}.'], [/^You can ask for another in (\d+) (second|minute|hour)s?\.$/, 'Vous pourrez en demander un autre dans {1} {u2}.', 'Podrás pedir otro en {1} {u2}.'],
  [/^Too many tries in a short time\. Try again in (\d+) (second|minute|hour)s?\.$/, 'Trop d’essais en peu de temps. Réessayez dans {1} {u2}.', 'Demasiados intentos en poco tiempo. Inténtalo en {1} {u2}.'],
];
export function planPhrase(text: string, lang: 'fr' | 'es', word: (s: string) => string): string | null {
  if (text.includes(' • ')) {
    const parts = text.split(' • '), said = parts.map(word);
    return said.some((x, i) => x !== parts[i]) ? said.join(' • ') : null;
  }
  for (const [find, fr, es] of P) {
    const m = text.match(find);
    if (m) return (lang === 'fr' ? fr : es).replace(/\{([tu]?)(\d)\}/g, (_, how: string, n: string) => { const x = m[Number(n)] ?? ''; return how === 't' ? cap(word(cap(x))) : how === 'u' ? UNIT[lang][x] + (m[1] === '1' ? '' : 's') : x; });
  }
  // "Wedding in Kigali" is made by this window. A name somebody typed is left alone: its first part is no word of ours.
  const m = text.match(/^(.+) in ([A-Z][a-z]+)$/), what = m && word(m[1]);
  return m && what && what !== m[1] ? `${what} ${lang === 'fr' ? 'à' : 'en'} ${m[2]}` : null;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
