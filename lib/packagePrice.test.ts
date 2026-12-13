import { describe, expect, it, vi } from 'vitest';
import { applyEffectivePrices } from './packagePrice';

/**
 * The list a booker picks from must show what the booking will charge. A package with a price for the booker's country
 * shows that price; one without keeps its base price.
 */
const base = (id: string) => ({ id, price: 100, currencyId: 'rwf', currencySymbol: 'FRw', currencyAbbreviation: 'RWF', name: 'Gold' });
const answer = (body: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => body }) as unknown as Response);

describe('applyEffectivePrices', () => {
  it('shows the price for the booker\'s country', async () => {
    const f = answer({ action: 1, data: { price: 70, currencyId: 'usd', currencySymbol: '$', currencyAbbreviation: 'USD' } });
    const [p] = await applyEffectivePrices([base('p1')], 'https://api.example', f);
    expect(p).toMatchObject({ price: 70, currencyAbbreviation: 'USD', currencyId: 'usd', currencySymbol: '$', name: 'Gold' });
    expect(f).toHaveBeenCalledWith('https://api.example/api/remote/public/packages/p1/effective-price');
  });

  it('keeps the base price when the server has no answer', async () => {
    for (const f of [answer({ action: 0 }), answer({}, false), vi.fn(async () => { throw new Error('offline'); })]) {
      const [p] = await applyEffectivePrices([base('p1')], 'https://api.example', f as unknown as typeof fetch);
      expect(p).toMatchObject({ price: 100, currencyAbbreviation: 'RWF' });
    }
  });

  it('prices every package on its own', async () => {
    const f = vi.fn(async (url: string) => ({ ok: true, json: async () => ({ action: 1, data: { price: url.includes('p1') ? 50 : 200, currencyAbbreviation: 'RWF' } }) }) as unknown as Response);
    const out = await applyEffectivePrices([base('p1'), base('p2')], 'https://api.example', f as unknown as typeof fetch);
    expect(out.map((x) => x.price)).toEqual([50, 200]);
  });
});

describe('the create-event pages use it', () => {
  it('the client and coordinator package loaders list the effective price', async () => {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    for (const f of ['app/components/events/client/useClientEvents.tsx', 'app/components/events/coordinator/useCoordinatorEvents.tsx']) {
      const src = readFileSync(path.resolve(__dirname, '..', f), 'utf8').replace(/\r\n/g, '\n');
      expect(src, f).toContain('setPhotographerPackages(await applyEffectivePrices(mappedPackages, apiUrl))');
    }
  });
});
