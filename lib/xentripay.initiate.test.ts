import { beforeEach, describe, expect, it, vi } from 'vitest';

// A plain function stands in for the network, so a dropped connection is a thrown error and nothing else.
let network: () => Promise<Response> = async () => new Response('{}');
vi.mock('@/app/providers/AuthProvider', () => ({ dashboardAuthFetch: () => network() }));
vi.mock('./api', () => ({ getApiUrl: () => 'https://api.example' }));

import { OutcomeUnknownError } from './fetchRetry';
import {
  initiateArchivePayment,
  initiateBookingPayment,
  initiatePhotobookExtrasPayment,
  initiateStreamingPayment,
  initiateTipPayment,
  UNCONFIRMED_START_MESSAGE,
} from './xentripay';

/**
 * Starting a payment can end three ways, and the screen must tell them apart: it worked, it was refused (the buyer
 * fixes something and tries again), or we do not know (a prompt may already be on the phone, so no retry is offered).
 */
const answer = (body: unknown, status = 200) => {
  network = async () => new Response(JSON.stringify(body), { status });
};

type Started = { success: boolean; error?: string; ambiguous?: boolean };
const starts: Array<[string, () => Promise<Started>]> = [
  ['booking', () => initiateBookingPayment('d1', '0788000000', 'MTN', 'MOBILE_MONEY')],
  ['archive', () => initiateArchivePayment('e1', 5000, 'c1', '0788000000', 'MTN', 'MOBILE_MONEY')],
  ['tip', () => initiateTipPayment('e1', 1000, 'c1', '0788000000', 'MTN')],
  ['streaming', () => initiateStreamingPayment('e1', 1000, 'c1', '0788000000', 'MTN')],
  ['photobook extras', () => initiatePhotobookExtrasPayment('b1', '0788000000', 'MTN', 'c1')],
];

describe.each(starts)('%s payment start', (_name, start) => {
  beforeEach(() => {
    network = async () => new Response('{}');
  });

  it('flags the backend ambiguous answer, under code or errorCode, and shows no raw text', async () => {
    answer({ action: 0, code: 'AMBIGUOUS', message: 'Payment outcome unknown at PAWAPAY for reference 123' }, 202);
    expect(await start()).toMatchObject({ success: false, ambiguous: true, error: UNCONFIRMED_START_MESSAGE });
    answer({ action: 0, errorCode: 'IN_PROGRESS', message: 'x' }, 400);
    expect(await start()).toMatchObject({ success: false, ambiguous: true, error: UNCONFIRMED_START_MESSAGE });
  });

  it('flags a connection that dropped as unknown', async () => {
    network = () => Promise.reject(new OutcomeUnknownError());
    expect(await start()).toMatchObject({ success: false, ambiguous: true, error: UNCONFIRMED_START_MESSAGE });
  });

  it('leaves a definite refusal retryable', async () => {
    answer({ action: 0, message: 'That phone number is not valid.' }, 400);
    const r = await start();
    expect(r.success).toBe(false);
    expect(r.ambiguous).toBeUndefined();
  });
});
