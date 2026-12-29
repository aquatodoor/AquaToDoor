/**
 * Titluri și descrieri de lungimea potrivită pentru rezultatele de căutare:
 * titlu circa 50-60 de caractere, descriere circa 140-160. Fără importuri, ca
 * testele să îl ruleze direct.
 */
export const titlu = { tinta: 50, maxim: 60 };
export const descriere = { tinta: 140, maxim: 160 };

export const curata = (text: string) => text.replace(/\s+/g, " ").trim();

/** Taie la limita unui cuvânt și pune puncte de suspensie. */
export function taie(text: string, maxim: number): string {
  if (text.length <= maxim) return text;
  const bucata = text.slice(0, maxim);
  const spatiu = bucata.lastIndexOf(" ");
  const taiat = spatiu >= maxim / 2 ? bucata.slice(0, spatiu) : bucata.slice(0, maxim - 1);
  return `${taiat.replace(/[\s,;:.|–-]+$/, "")}…`;
}

/** Adaugă pe rând completările care încap, până la lungimea dorită. */
function completeaza(baza: string, completari: string[], limite: { tinta: number; maxim: number }) {
  let text = taie(baza, limite.maxim);
  for (const completare of completari) {
    if (text.length >= limite.tinta) break;
    if (completare && text.length + completare.length <= limite.maxim) text += completare;
  }
  return text;
}

export const compuneTitlu = (baza: string, completari: string[]) => completeaza(curata(baza), completari, titlu);

/** Completările descrierii sunt propoziții întregi. */
export function compuneDescriere(baza: string, completari: string[]) {
  const inceput = curata(baza);
  const cuPunct = !inceput || /[.!?…]$/.test(inceput) ? inceput : `${inceput}.`;
  return completeaza(
    cuPunct,
    completari.filter(Boolean).map((c) => ` ${curata(c)}`),
    descriere,
  ).trim();
}

/**
 * Ce rămâne dintr-un text când se compară dacă e copiat: fără majuscule,
 * diacritice, semne și cifre. „Bidon de 9 litri.” și „Bidon de 5 litri” sunt
 * aceeași descriere cu alt număr.
 */
export const amprentaText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z\u0400-\u04ff]+/g, " ")
    .trim();
