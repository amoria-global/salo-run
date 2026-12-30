/**
 * Maps a PawaPay operator `iconKey` to a /public logo asset, with a
 * graceful fallback so the payment UI never shows a broken image.
 *
 * The same file as on the website. Shared by the payment window and PaymentMethodPicker so the operator
 * tiles render the same real logos (MoMo, Airtel, M-Pesa, …) instead
 * of a phone emoji. The files in public/pay are the icons of the companies' own apps; docs/landing/ASSETS.md says which. Operators we don't yet ship a brand asset for fall
 * back to a clean generic mobile-money icon (never a 404).
 */

export const GENERIC_OPERATOR_ICON = '/mobile-money.svg';
export const CARD_ICON = '/cards.png';

export function iconForOperator(iconKey: string): string {
  switch ((iconKey || '').toLowerCase()) {
    case 'mtn': return '/pay/momo.webp';
    case 'airtel': return '/pay/airtel.svg';
    case 'mpesa': return '/pay/mpesa.svg';
    case 'vodafone': return '/pay/vodafone.svg';
    case 'orange': return '/orange.svg';
    case 'free': return '/pay/mixx-sn.webp';
    case 'tigo': return '/pay/mixx-tz.webp';
    case 'zamtel': return '/pay/zamtel.webp';
    case 'halotel': return '/pay/halopesa.webp';
    case 'card': return CARD_ICON;
    default: return GENERIC_OPERATOR_ICON;
  }
}

/** Free Money in Senegal has been Mixx by Yas since the end of 2024. Until the server says so, both names stand, as Tanzania has them. */
export const nameForOperator = (name: string): string => (name === 'Free Money' ? 'Mixx by Yas (Free Money)' : name);

/**
 * <img onError> handler — swaps a missing operator logo for the generic
 * mobile-money icon exactly once (guards against an infinite loop if the
 * fallback itself were ever missing).
 */
export function handleLogoError(e: React.SyntheticEvent<HTMLImageElement>): void {
  const img = e.currentTarget;
  if (img.dataset.fallback === '1') return;
  img.dataset.fallback = '1';
  img.src = GENERIC_OPERATOR_ICON;
}
