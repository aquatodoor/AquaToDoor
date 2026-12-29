/**
 * Planul de apă al unei firme pe patru săptămâni: la fiecare comandă se iau
 * atâtea bucăți cât să ajungă până la următoarea, ținând cont de ce a rămas.
 * Funcție pură. Sumele (în bani) vin din prețurile socotite pe server
 * (lib/preturi/produs.ts): aici doar se aleg după numărul de bucăți.
 */
import type { Treapta } from "../preturi/produs.ts";

export const SAPTAMANI = 4;

export type Pret = {
  /** `totaluri[n - 1]`: cât costă n bucăți. */
  totaluri: number[];
  trepte: Treapta[];
};

/**
 * Peste cât ține tabelul, se iau blocuri din cantitatea cu cel mai mic preț pe
 * bucată (cea mai mare, la egalitate), apoi restul. Așa rămân și reducerile la
 * cantitate, și grupurile „cumperi X, primești Y”.
 */
export function costBucati({ totaluri, trepte }: Pret, bucati: number) {
  if (bucati < 1) return 0;
  if (bucati <= totaluri.length) return totaluri[bucati - 1];
  const bloc = totaluri.reduce((cel, total, i) => (total * cel <= totaluri[cel - 1] * (i + 1) ? i + 1 : cel), 1);
  const blocuri = Math.ceil((bucati - totaluri.length) / bloc);
  const rest = bucati - blocuri * bloc;
  const grupat = blocuri * totaluri[bloc - 1] + (rest > 0 ? totaluri[rest - 1] : 0);
  // reducerea la cantitate prinde toate bucățile, deci și restul
  return Math.min(grupat, bucati * trepte.reduce((pret, t) => (bucati >= t.deLa ? t.unitar : pret), trepte[0].unitar));
}

export function planAprovizionare({
  angajati,
  litriPeZi,
  zile,
  saptamani,
  litriBucata,
}: {
  angajati: number;
  litriPeZi: number;
  /** Zile de lucru pe săptămână. */
  zile: number;
  /** Cât trebuie să ajungă o comandă. */
  saptamani: number;
  litriBucata: number;
}) {
  const necesar = angajati * litriPeZi * zile * saptamani;
  let stoc = 0;
  const comenzi = Array.from({ length: SAPTAMANI / saptamani }, () => {
    // o zecime în plus din virgula mobilă nu cere încă o bucată
    const bucati = Math.max(0, Math.ceil((necesar - stoc) / litriBucata - 1e-9));
    const inainte = stoc;
    const dupa = stoc + bucati * litriBucata;
    stoc = Math.max(0, dupa - necesar);
    return { bucati, inainte, dupa, ramas: stoc };
  });
  return { necesar, comenzi };
}
