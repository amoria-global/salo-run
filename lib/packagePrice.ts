/**
 * The price a booker is CHARGED depends on their country (a photographer can set a price per country), but the
 * package list carries only the base price. The create-event pages listed the base price, so a booker saw one amount
 * and the booking charged another. This asks the server for each package's effective price and lays it over the
 * list. Where the server has no answer for a package, that package keeps its base price, as before.
 */
export interface PricedPackage {
  id: string;
  price: number;
  currencyId: string;
  currencySymbol: string;
  currencyAbbreviation: string;
}

export async function applyEffectivePrices<T extends PricedPackage>(
  packages: T[],
  apiUrl: string,
  doFetch: typeof fetch = fetch,
): Promise<T[]> {
  return Promise.all(
    packages.map(async (pkg) => {
      if (!pkg.id) return pkg;
      try {
        const res = await doFetch(`${apiUrl}/api/remote/public/packages/${encodeURIComponent(pkg.id)}/effective-price`);
        if (!res.ok) return pkg;
        const body = await res.json();
        const d = body?.action === 1 ? body.data : null;
        if (!d || typeof d.price !== 'number' || typeof d.currencyAbbreviation !== 'string' || !d.currencyAbbreviation) return pkg;
        return {
          ...pkg,
          price: d.price,
          currencyId: typeof d.currencyId === 'string' && d.currencyId ? d.currencyId : pkg.currencyId,
          currencySymbol: typeof d.currencySymbol === 'string' ? d.currencySymbol : pkg.currencySymbol,
          currencyAbbreviation: d.currencyAbbreviation,
        };
      } catch {
        return pkg;
      }
    }),
  );
}
