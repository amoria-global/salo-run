import { isOutcomeUnknown } from './fetchRetry';

/**
 * How a payment start that did not come back clean is reported to a screen. Shared by the checkout helpers and the
 * donation helper, so every payment start tells "we do not know" apart from "it was refused" the same way.
 */

/** What a buyer is told when a payment start may already have reached the gateway. Never offered with a retry. */
export const UNCONFIRMED_START_MESSAGE = 'We could not confirm whether the payment prompt was sent. Check your phone and your messages before trying again.';

/**
 * True when the backend says it does not know how a payment start ended (AMBIGUOUS: the prompt may already be on the
 * phone; IN_PROGRESS: an earlier attempt is still open). The code arrives as code or errorCode.
 */
export function isUnconfirmedAnswer(result: unknown): boolean {
  const r = result as { code?: unknown; errorCode?: unknown } | null | undefined;
  return r?.code === 'AMBIGUOUS' || r?.code === 'IN_PROGRESS' || r?.errorCode === 'AMBIGUOUS' || r?.errorCode === 'IN_PROGRESS';
}

export function unconfirmedStart(): { success: false; error: string; ambiguous: true } {
  return { success: false, error: UNCONFIRMED_START_MESSAGE, ambiguous: true };
}

/** A request that threw while starting a payment. A dropped connection is an unknown outcome, anything else a plain error. */
export function startThrown(error: unknown): { success: false; error: string; ambiguous?: true } {
  if (isOutcomeUnknown(error)) return unconfirmedStart();
  return { success: false, error: error instanceof Error ? error.message : 'Network error' };
}
