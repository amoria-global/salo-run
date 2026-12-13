/**
 * Retrying a request that did not get an answer.
 *
 * Only a request that cannot change anything is safe to send again. A POST that never got an answer may still have
 * reached the server: a payment start may already have put a prompt on the buyer's phone, and a withdrawal
 * verification may already have been used. Sending it again charges twice (docs/PAYMENTS.md, rule 2). So reads are
 * tried up to three times, and anything else exactly once, failing with an error that says the outcome is unknown.
 */
export class OutcomeUnknownError extends Error {
  readonly outcomeUnknown = true;
  constructor() {
    super('The connection dropped before we heard back from the server. Check that your last action went through before trying again.');
    this.name = 'OutcomeUnknownError';
  }
}

/** True for an error from a request that may already have been processed. Payment screens show "check your phone". */
export function isOutcomeUnknown(error: unknown): boolean {
  return error instanceof OutcomeUnknownError
    || (typeof error === 'object' && error !== null && (error as { outcomeUnknown?: unknown }).outcomeUnknown === true);
}

const REPLAYABLE = new Set(['GET', 'HEAD']);

export async function fetchWithRetry(
  doFetch: (url: string, init: RequestInit) => Promise<Response>,
  url: string,
  init: RequestInit,
  pause: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<Response> {
  const method = (init.method ?? 'GET').toUpperCase();
  const streamed = typeof ReadableStream !== 'undefined' && init.body instanceof ReadableStream;
  const maxAttempts = REPLAYABLE.has(method) && !streamed ? 3 : 1;
  for (let attempt = 1; ; attempt++) {
    try {
      return await doFetch(url, init);
    } catch (err) {
      if (attempt < maxAttempts) {
        await pause(300 * attempt);
        continue;
      }
      // Never put the request address in a message a person reads.
      if (maxAttempts === 1) throw new OutcomeUnknownError();
      throw new Error('We could not reach the server. Check your internet connection and try again.');
    }
  }
}
