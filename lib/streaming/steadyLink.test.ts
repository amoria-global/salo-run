import { describe, expect, it } from 'vitest';
import { freshest, steadyLink, streamOf } from './steadyLink';

const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const signed = (sub: string, exp: number) => `https://customer-x.cloudflarestream.com/${b64({ alg: 'RS256' })}.${b64({ sub, exp })}.c2ln/webRTC/play`;
const plain = (id: string) => `https://customer-x.cloudflarestream.com/${id}/webRTC/play`;

describe('the link to a live stream', () => {
  it('stays when only its signature is new, so nobody\'s picture breaks off', () => { const now = signed('abc', 1); expect(steadyLink(now, signed('abc', 2))).toBe(now); });
  it('changes for another stream, and when the first signed one arrives', () => {
    expect(steadyLink(signed('abc', 1), signed('def', 1))).toBe(signed('def', 1)); expect(steadyLink(plain('abc'), signed('abc', 1))).toBe(signed('abc', 1)); expect(steadyLink(signed('abc', 1), plain('abc'))).toBe(signed('abc', 1));
  });
  it('is kept when the server leaves it out, as it does for somebody it does not know', () => { expect(steadyLink(plain('abc'), undefined)).toBe(plain('abc')); expect(steadyLink(undefined, plain('abc'))).toBe(plain('abc')); expect(steadyLink(undefined, undefined)).toBeUndefined(); });
  it('connects again with the newest signature of the same stream', () => { expect(freshest(signed('abc', 1), signed('abc', 9))).toBe(signed('abc', 9)); expect(freshest(signed('abc', 1), signed('def', 9))).toBe(signed('abc', 1)); expect(freshest(plain('abc'), undefined)).toBe(plain('abc')); });
  it('is never mistaken when it cannot be read', () => { expect(streamOf('https://x/a.b.c/webRTC/play')).toBeNull(); expect(steadyLink('https://x/a.b.c/p', 'https://x/a.b.d/p')).toBe('https://x/a.b.d/p'); });
});
