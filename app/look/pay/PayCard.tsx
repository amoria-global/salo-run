import './pay.css';

/**
 * The ways to pay as four small cards, each in its brand's own colour with its own logo. Drawn as pictures, so they are sharp at any size
 * and fit inside other drawings too. Each one still says its name to a screen reader.
 */
const WAYS = { momo: 'MTN MoMo', airtel: 'Airtel Money', visa: 'Visa', mastercard: 'Mastercard' } as const;
export type Way = keyof typeof WAYS;
/** The Visa name, drawn, so that no package of icons has to come along for one word. */
export const Visa = ({ size = 62, color = '#fff', ...at }: { size?: number; color?: string; x?: string; y?: string }) => <svg viewBox="0 0 24 24" width={size} height={size} fill={color} aria-hidden="true" {...at}><path d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z" /></svg>;
const GROUND: Record<Way, string> = { momo: '#FFCB05', airtel: '#ED1B24', visa: '#1434CB', mastercard: '#1B1B1D' };

export function PayCard({ way, ...at }: { way: Way; x?: number; y?: number; width?: number; height?: number }) {
  return (
    <svg className="pm-card" viewBox="0 0 96 60" role="img" aria-label={WAYS[way]} {...at}>
      <rect width="96" height="60" rx="8" fill={GROUND[way]} />
      {way === 'momo' && <image href="/pay/momo.webp" x="26" y="6" width="44" height="48" preserveAspectRatio="xMidYMid meet" />}
      {way === 'airtel' && <image href="/pay/airtel.svg" x="25" y="6" width="46" height="48" preserveAspectRatio="xMidYMid meet" />}
      {way === 'visa' && <Visa x="17" y="-1" />}
      {way === 'mastercard' && (
        <g>
          <circle cx="38.5" cy="30" r="16" fill="#EB001B" />
          <circle cx="57.5" cy="30" r="16" fill="#F79E1B" />
          <path d="M48 17.13a16 16 0 0 1 0 25.74a16 16 0 0 1 0-25.74z" fill="#FF5F00" />
        </g>
      )}
      {/* Light across the card, and the thin bright edge real plastic has. */}
      <path d="M8 0H62L30 60H8a8 8 0 0 1-8-8V8a8 8 0 0 1 8-8z" fill="#fff" opacity=".11" />
      <rect x=".6" y=".6" width="94.8" height="58.8" rx="7.4" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="1.2" />
    </svg>
  );
}

