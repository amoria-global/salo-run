// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { translateDashboardText as t } from '@/app/context/LanguageContext';

describe('sentences with numbers in the planning window', () => {
  it.each([
    ['16 hrs', '16 h', '16 h'], ['7 days', '7 jours', '7 días'], ['Up to 100,000 RWF', 'Jusqu’à 100,000 RWF', 'Hasta 100,000 RWF'], ['1,000,000+ RWF', 'Plus de 1,000,000 RWF', 'Más de 1,000,000 RWF'],
    ['RWF 910,000 above your maximum', 'RWF 910,000 au-dessus de votre maximum', 'RWF 910,000 por encima de tu máximo'], ['Within 7 days after the event', 'En 7 jours après l’événement', '7 días después del evento'],
    ['16-hour wedding • 300 photos • 2 short videos (30s) • 1 long video (15 min) • Same-day highlights', 'Mariage, 16 heures • 300 photos • 2 vidéos courtes (30s) • 1 vidéo longue (15 min) • Photos le jour même', 'Boda, 16 horas • 300 fotos • 2 vídeos cortos (30s) • 1 vídeo largo (15 min) • Fotos el mismo día'],
    ['Price guide (Gold: RWF 499,628) • Price guide (Silver: USD 450 → RWF 419,530)', 'Prix habituel (Gold : RWF 499,628) • Prix habituel (Silver : USD 450 → RWF 419,530)', 'Precio habitual (Gold: RWF 499,628) • Precio habitual (Silver: USD 450 → RWF 419,530)'],
    ['Too many tries in a short time. Try again in 3 minutes.', 'Trop d’essais en peu de temps. Réessayez dans 3 minutes.', 'Demasiados intentos en poco tiempo. Inténtalo en 3 minutos.'], ['You can ask for another in 1 minute.', 'Vous pourrez en demander un autre dans 1 minute.', 'Podrás pedir otro en 1 minuto.'],
    ['Wedding in Kigali', 'Mariage à Kigali', 'Boda en Kigali'],
  ])('%s', (en, fr, es) => { expect(t(en, 'fr')).toBe(fr); expect(t(en, 'es')).toBe(es); expect(t(en, 'en')).toBe(en); });
  it('leaves names people gave alone', () => { for (const x of ['Umuganura in Kigali', 'Kigali Convention Centre, Kigali', 'Aline • Eric']) expect(t(x, 'fr')).toBe(x); });
  it('never changes a sum', () => { for (const x of ['705,000 RWF', '100,000 – 200,000 RWF', 'RWF 415,000']) expect(t(x, 'es')).toBe(x); });
});
