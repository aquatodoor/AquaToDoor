import "server-only";
/**
 * Limită pentru parolele greșite, în memoria procesului (un singur server,
 * docs/arhitectura.md, secțiunea 5). Codul din aplicație are blocare proprie,
 * în Better Auth.
 */
const FEREASTRA = 15 * 60_000;
const incercari = new Map<string, { n: number; pana: number }>();

export function preaMulte(cheie: string, maxim: number): boolean {
  const stare = incercari.get(cheie);
  return Boolean(stare && stare.pana > Date.now() && stare.n >= maxim);
}

export function noteazaEsec(cheie: string) {
  const acum = Date.now();
  // memoria nu crește la nesfârșit
  if (incercari.size > 5000) for (const [k, v] of incercari) if (v.pana <= acum) incercari.delete(k);
  const stare = incercari.get(cheie);
  if (!stare || stare.pana <= acum) incercari.set(cheie, { n: 1, pana: acum + FEREASTRA });
  else stare.n++;
}

export const uita = (cheie: string) => incercari.delete(cheie);
