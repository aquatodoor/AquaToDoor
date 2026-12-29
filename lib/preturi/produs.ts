/**
 * Prețul unui singur produs pe pagina lui: totalul pentru fiecare cantitate și
 * treptele de reducere. Trece prin aceeași funcție ca și comanda, deci suma de
 * pe pagină este cea din coș. Funcție pură, folosită pe server.
 */
import { calculeazaCos, type OfertaCalcul, type ProdusCalcul } from "./calcul.ts";

/** Cât se poate alege pe pagina de produs. */
export const MAXIM_PE_PAGINA = 99;

export type Treapta = { deLa: number; unitar: number };

export function tablouPret(produs: ProdusCalcul, oferte: OfertaCalcul[]) {
  const produse = new Map([[produs.id, produs]]);
  /** `totaluri[n - 1]`: produsele a n bucăți, cu reducerile scăzute, fără livrare și garanție. */
  const totaluri = Array.from({ length: MAXIM_PE_PAGINA }, (_, i) => {
    const calcul = calculeazaCos({ linii: [{ produsId: produs.id, cantitate: i + 1 }], produse, oferte });
    return calcul.subtotal - calcul.reducere;
  });
  const trepte: Treapta[] = [{ deLa: 1, unitar: totaluri[0] }];
  for (const { deLa } of [...produs.reduceriCantitate].sort((a, b) => a.deLa - b.deLa)) {
    if (deLa < 2 || deLa > MAXIM_PE_PAGINA) continue;
    const unitar = Math.round(totaluri[deLa - 1] / deLa);
    // o ofertă mai bună decât treapta o face fără rost
    if (unitar < trepte.at(-1)!.unitar) trepte.push({ deLa, unitar });
  }
  return { totaluri, trepte };
}
