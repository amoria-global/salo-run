import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildEnvelope, createSentrySink, installCrashReporting, isAppBreaking, isNoise, parseDsn } from './sentrySink';
import { presentError } from './presentError';
import { setErrorSink } from './report';

const DSN = 'https://abc123publickey@o1.ingest.de.sentry.io/4501';

/** Reports go out as Sentry envelopes, tagged with the support code, scrubbed, rate limited, and never a second failure. */
describe('parseDsn', () => {
  it('reads key, host and project from a DSN', () => {
    expect(parseDsn(DSN)).toEqual({ protocol: 'https', key: 'abc123publickey', host: 'o1.ingest.de.sentry.io', projectId: '4501' });
  });
  it.each([undefined, null, '', 'not a dsn', 'https://host/123', 'ftp://k@h/1', 'https://k@h/abc'])('rejects %j', (bad) => {
    expect(parseDsn(bad as string)).toBeNull();
  });
});

describe('buildEnvelope', () => {
  const opts = { dsn: DSN, app: 'mobile', platform: 'android', release: '2.3.2' };

  it('is three JSON lines: header, item type, event', () => {
    const { body } = buildEnvelope({ kind: 'toast', where: 'album.create', code: 'UNEXPECTED_ERROR', supportCode: '7F3-A2C', detail: {} }, opts, 1_700_000_000_000);
    const [h, i, e] = body.split('\n').map((l) => JSON.parse(l));
    expect(h.dsn).toBe(DSN);
    expect(i).toEqual({ type: 'event' });
    expect(e.tags).toMatchObject({ app: 'mobile', platform: 'android', support_code: '7F3-A2C', error_code: 'UNEXPECTED_ERROR', where: 'album.create' });
    expect(e.release).toBe('2.3.2');
    expect(e.timestamp).toBe(1_700_000_000);
  });

  it('marks a crash fatal and scrubs personal data out of the message and detail', () => {
    const { body } = buildEnvelope(
      { kind: 'crash', where: 'js.fatal', detail: { message: 'failed for jo@mail.com on +250 788 123 456 Bearer abc.def-123', token: 'secret' } },
      opts,
      1,
    );
    const e = JSON.parse(body.split('\n')[2]);
    expect(e.level).toBe('fatal');
    const text = JSON.stringify(e);
    expect(text).not.toContain('jo@mail.com');
    expect(text).not.toContain('788');
    expect(text).not.toContain('abc.def-123');
    expect(text).not.toContain('secret');
  });
});

describe('createSentrySink', () => {
  const mk = (extra: Record<string, unknown> = {}) => {
    const calls: { url: string; init: RequestInit }[] = [];
    let t = 1_000_000;
    const fetchImpl = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return {} as Response;
    }) as unknown as typeof fetch;
    const sink = createSentrySink({ dsn: DSN, app: 'mobile', platform: 'ios', fetchImpl, now: () => t, ...extra })!;
    return { sink, calls, advance: (ms: number) => (t += ms), fetchImpl };
  };

  it('posts to the project envelope endpoint with the public key', () => {
    const { sink, calls } = mk();
    sink({ kind: 'sheet', where: 'pay', code: 'X', supportCode: 'AAA-111', detail: {} });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('https://o1.ingest.de.sentry.io/api/4501/envelope/');
    expect((calls[0].init.headers as Record<string, string>)['X-Sentry-Auth']).toContain('sentry_key=abc123publickey');
  });

  it('can post through the website tunnel instead of the Sentry host', () => {
    const { sink, calls } = mk({ endpoint: '/api/monitoring' });
    sink({ kind: 'toast', where: 'w', detail: {} });
    expect(calls[0].url).toBe('/api/monitoring');
  });

  it('sends the same failure once a minute and again after that', () => {
    const { sink, calls, advance } = mk();
    const r = { kind: 'toast', where: 'album.create', code: 'UNEXPECTED_ERROR', supportCode: 'AAA-111', detail: {} };
    sink(r);
    sink(r);
    expect(calls).toHaveLength(1);
    advance(61_000);
    sink(r);
    expect(calls).toHaveLength(2);
  });

  it('allows ten different events a minute, no more', () => {
    const { sink, calls } = mk();
    for (let i = 0; i < 25; i++) sink({ kind: 'toast', where: `w${i}`, detail: {} });
    expect(calls).toHaveLength(10);
  });

  it('swallows a failing network and a throwing fetch', async () => {
    const reject = createSentrySink({ dsn: DSN, app: 'a', platform: 'p', fetchImpl: (() => Promise.reject(new Error('offline'))) as unknown as typeof fetch })!;
    expect(() => reject({ kind: 'toast', where: 'x', detail: {} })).not.toThrow();
    const sync = createSentrySink({ dsn: DSN, app: 'a', platform: 'p', fetchImpl: (() => { throw new Error('boom'); }) as unknown as typeof fetch })!;
    expect(() => sync({ kind: 'toast', where: 'y', detail: {} })).not.toThrow();
    await Promise.resolve();
  });

  it('is off without a valid DSN', () => {
    expect(createSentrySink({ dsn: '', app: 'a', platform: 'p' })).toBeNull();
    expect(createSentrySink({ dsn: 'nope', app: 'a', platform: 'p' })).toBeNull();
  });
});

describe('installCrashReporting', () => {
  const fakeWindow = () => {
    const handlers = new Map<string, (e: Event) => void>();
    return {
      handlers,
      addEventListener: (type: string, fn: (e: Event) => void) => void handlers.set(type, fn),
      removeEventListener: (type: string) => void handlers.delete(type),
    };
  };

  it('reports an uncaught error and an unhandled rejection, scrubbed, and can be undone', () => {
    const w = fakeWindow();
    const report = vi.fn();
    const undo = installCrashReporting(report, w as never);

    w.handlers.get('error')!({ error: new Error('render failed for jo@mail.com'), message: 'x' } as unknown as Event);
    w.handlers.get('unhandledrejection')!({ reason: new Error('nope') } as unknown as Event);

    expect(report).toHaveBeenCalledTimes(2);
    expect(report.mock.calls[0][0]).toMatchObject({ kind: 'crash', where: 'window.error' });
    expect(report.mock.calls[1][0]).toMatchObject({ kind: 'crash', where: 'window.unhandledrejection' });
    expect(JSON.stringify(report.mock.calls[0][0])).not.toContain('jo@mail.com');

    undo();
    expect(w.handlers.size).toBe(0);
  });

  it('does nothing without a window and never throws from a broken reporter', () => {
    expect(() => installCrashReporting(vi.fn(), undefined)).not.toThrow();
    const w = fakeWindow();
    installCrashReporting(() => {
      throw new Error('tracker down');
    }, w as never);
    expect(() => w.handlers.get('error')!({ error: new Error('x'), message: 'x' } as unknown as Event)).not.toThrow();
  });
});

describe('the server support code', () => {
  afterEach(() => setErrorSink(null));

  it('is shown instead of a generated one, so the person reads out the code in the backend log', () => {
    const p = presentError({ status: 500, message: 'x', body: { action: 0, errorCode: 'UNEXPECTED_ERROR', supportCode: 'K7M-9PQ' } });
    expect(p.supportCode).toBe('K7M-9PQ');
  });

  it('ignores a malformed one and makes its own for an unknown failure', () => {
    const p = presentError({ status: 500, message: 'x', body: { supportCode: '<script>' } });
    expect(p.supportCode).toMatch(/^[A-Z2-9]{3}-[A-Z2-9]{3}$/);
  });
});

/** What Sentry showed in production (LANDING-2 to LANDING-5): other people's scripts and dropped connections. */
describe('isNoise', () => {
  const crash = (message: string, stack = '') => ({ kind: 'crash' as const, where: 'window.error', detail: { message, stack } });

  it.each([
    ['an in-app browser script', crash('Error invoking postMessage: Java object is gone', 'Error\n    at sendDataToNative (iabjs://navigation_performance_logger_android:1:11722)')],
    ['a browser extension', crash('x is not a function', 'at f (chrome-extension://abcdef/content.js:1:1)')],
    ['a cross-origin script error', crash('Script error.')],
    ['the iOS in-app bridge with no frame of ours', crash("undefined is not an object (evaluating 'window.webkit.messageHandlers')")],
    ['a dropped connection', crash('Failed to fetch')],
    ['a page translator rewriting the nodes React owns', crash("Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.")],
    ['a script injected by an extension', crash('window.__routes is not iterable')],
  ])('drops %s', (_name, report) => {
    expect(isNoise(report)).toBe(true);
  });

  it.each([
    ['a real crash from our bundle', crash("Cannot read properties of undefined (reading 'id')", 'at Page (https://connekyt.com/_next/static/chunks/app.js:1:1)')],
    ['the iOS bridge called from our bundle', crash("undefined is not an object (evaluating 'window.webkit.messageHandlers')", 'at x (https://connekyt.com/_next/static/chunks/app.js:1:1)')],
    ['a failure we handled and showed', { kind: 'toast' as const, where: 'pay', detail: { message: 'Failed to fetch' } }],
  ])('keeps %s', (_name, report) => {
    expect(isNoise(report)).toBe(false);
  });

  it('never reaches the network', () => {
    const fetchImpl = vi.fn(async () => ({}) as Response) as unknown as typeof fetch;
    const sink = createSentrySink({ dsn: DSN, app: 'landing', platform: 'web', fetchImpl })!;
    sink(crash('Script error.'));
    sink(crash('Failed to fetch'));
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('severity', () => {
  const level = (r: Parameters<typeof buildEnvelope>[0]) =>
    JSON.parse(buildEnvelope(r, { dsn: DSN, app: 'landing', platform: 'web' }, 1).body.split('\n')[2]).level;

  it('is error for an uncaught error or rejection on a page that is still running', () => {
    expect(level({ kind: 'crash', where: 'window.error', detail: {} })).toBe('error');
    expect(level({ kind: 'crash', where: 'window.unhandledrejection', detail: {} })).toBe('error');
  });

  it('stays fatal when the whole app or page broke', () => {
    expect(level({ kind: 'crash', where: 'page.crash', detail: {} })).toBe('fatal');
    expect(level({ kind: 'crash', where: 'js.fatal', detail: {} })).toBe('fatal');
    expect(isAppBreaking({ kind: 'toast', where: 'page.crash', detail: {} })).toBe(false);
  });
});
