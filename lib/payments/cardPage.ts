/**
 * Card payments happen on the provider's page. It used to open in a new tab after the request had answered, which phones block, so
 * people waited for a page that never came. It now opens in this same tab. What we need to finish the story is kept until they are
 * back: CardPaymentReturn picks it up, asks the backend what happened, and never invites a second payment while that is unclear.
 */
export type CardPayment = { refid: string; paymentUrl: string; kind: 'booking' | 'donation'; startedAt: number };

const KEY = 'connekyt:card-payment';
const KEEP_MS = 2 * 60 * 60 * 1000;
/** On the address the provider sends people back to, so a return is told apart from pressing Back. */
export const RETURN_PARAM = 'cardReturn';

/** Where the provider should send the person afterwards: the page they are on now. */
export function cardReturnUrl(href: string = window.location.href): string {
  const url = new URL(href);
  if (url.protocol === 'http:') {
    url.protocol = 'https:';
    url.port = '';
    url.hostname = 'dashboard.connekyt.com';
  }
  url.searchParams.set(RETURN_PARAM, '1');
  return url.toString();
}

/** Leaves for the provider's page. Returns false, and stays, when the address is not a secure web address. */
export function goToCardPage(
  payment: Omit<CardPayment, 'startedAt'>,
  leave: (url: string) => void = (url) => window.location.assign(url),
): boolean {
  if (!/^https:\/\//i.test(payment.paymentUrl)) return false;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...payment, startedAt: Date.now() }));
  } catch {
    // private mode: they can still pay, and the payments page shows the result
  }
  leave(payment.paymentUrl);
  return true;
}

export function waitingCardPayment(now: number = Date.now()): CardPayment | null {
  try {
    const p = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as CardPayment | null;
    if (!p?.refid || now - p.startedAt > KEEP_MS) return null;
    return p;
  } catch {
    return null;
  }
}

export function forgetCardPayment(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nothing was kept
  }
}
