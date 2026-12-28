/** Slug care dă 404 din Proxy; ține build-ul în viață când lista e goală. */
const SLUG_GOL = "__gol__";

/**
 * Cu `ensureStatic`, generateStaticParams trebuie să întoarcă cel puțin o valoare
 * (docs/arhitectura.md, secțiunea 3.3).
 */
export function parametriSlug<C extends string = "slug">(
  sluguri: string[],
  cheie: C = "slug" as C,
): Record<C, string>[] {
  const valori = sluguri.length ? sluguri : [SLUG_GOL];
  return valori.map((valoare) => ({ [cheie]: valoare }) as Record<C, string>);
}
