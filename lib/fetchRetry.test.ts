import { describe, expect, it, vi } from 'vitest';
import { fetchWithRetry, isOutcomeUnknown, OutcomeUnknownError } from './fetchRetry';

/**
 * A POST that never got an answer may already have been processed, so it is sent once. Before this, every request was
 * sent up to three times when the connection dropped, payment starts and withdrawal verification included.
 */
const down = () => vi.fn(async () => { throw new TypeError('Failed to fetch'); });
const instant = async () => {};

describe('fetchWithRetry', () => {
  it('sends a POST exactly once and reports an unknown outcome', async () => {
    const f = down();
    const err = await fetchWithRetry(f, 'https://api.example/pay', { method: 'POST', body: '{}' }, instant).catch((e) => e);
    expect(f).toHaveBeenCalledTimes(1);
    expect(err).toBeInstanceOf(OutcomeUnknownError);
    expect(isOutcomeUnknown(err)).toBe(true);
  });

  it('treats PUT, PATCH and DELETE like a POST', async () => {
    for (const method of ['PUT', 'PATCH', 'DELETE']) {
      const f = down();
      await fetchWithRetry(f, 'https://api.example/x', { method }, instant).catch(() => {});
      expect(f).toHaveBeenCalledTimes(1);
    }
  });

  it('still tries a read three times, then says so without showing the address', async () => {
    const f = down();
    const err = await fetchWithRetry(f, 'https://api.example/secret/path?token=abc', {}, instant).catch((e) => e);
    expect(f).toHaveBeenCalledTimes(3);
    expect(isOutcomeUnknown(err)).toBe(false);
    expect(String(err.message)).not.toContain('api.example');
    expect(String(err.message)).not.toContain('token');
  });

  it('returns a read that works on a later try', async () => {
    const ok = new Response('{}');
    const f = vi.fn().mockRejectedValueOnce(new TypeError('x')).mockResolvedValueOnce(ok);
    expect(await fetchWithRetry(f, 'https://api.example/x', { method: 'GET' }, instant)).toBe(ok);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('never shows the address of a POST either', async () => {
    const err = await fetchWithRetry(down(), 'https://api.example/pay?x=1', { method: 'POST' }, instant).catch((e) => e);
    expect(String(err.message)).not.toContain('api.example');
  });
});
