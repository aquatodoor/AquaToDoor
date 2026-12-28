/**
 * Pentru titluri cu text din panou, care pot avea cuvinte lungi într-o coloană
 * îngustă: cât de lat e, în em, cel mai lat cuvânt, estimat pe litere cu puțină
 * rezervă. Clasa `titlu-incape` (app/globals.css) micșorează titlul numai dacă
 * acel cuvânt n-ar încăpea pe un rând.
 */
const latimeLitera = (litera: string) =>
  /[mwMW]/.test(litera) ? 0.9 : /\p{Lu}/u.test(litera) ? 0.74 : /[iîjltfr.,:;'’!()-]/.test(litera) ? 0.39 : 0.59;

export function incape(text: string) {
  const latimi = text.split(/[\s\-‐–—/]+/).map((cuvant) => [...cuvant].reduce((suma, litera) => suma + latimeLitera(litera), 0));
  return { "--latime": Math.max(1, ...latimi).toFixed(2) } as React.CSSProperties;
}
