/**
 * Afișarea sumelor. Toate sumele sunt numere întregi, în bani (100 bani = 1 leu).
 * Formatarea e scrisă de mână ca serverul și browserul să dea același text.
 */

/** `1234567` -> `12.345,67`; fără zecimale când suma e rotundă. */
export function formatLei(bani: number): string {
  const semn = bani < 0 ? "−" : "";
  const absolut = Math.abs(Math.round(bani));
  const lei = String(Math.floor(absolut / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const rest = absolut % 100;
  return `${semn}${lei}${rest ? `,${String(rest).padStart(2, "0")}` : ""}`;
}

/** `45`, `45,5` sau `45.50` scrise de om -> bani; `null` dacă nu e o sumă. */
export function citesteLei(text: string): number | null {
  const m = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(text.replace(/\s/g, ""));
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || 0);
}

/** `4550` -> `45,50`, pentru un câmp de formular (fără separator de mii). */
export function leiPentruCamp(bani: number): string {
  const rest = bani % 100;
  return `${Math.floor(bani / 100)}${rest ? `,${String(rest).padStart(2, "0")}` : ""}`;
}

/** Prețul pe litru, în bani, rotunjit o singură dată; 0 când nu există (nu e apă sau n-are preț). */
export function pretPeLitru(pret: number, volumMl: number, unitati = 1): number {
  if (volumMl <= 0) return 0;
  return Math.round((pret * 1000) / (volumMl * unitati));
}

/** `9000` -> `9`, `500` -> `0,5`, `1500` -> `1,5`. */
export function formatLitri(volumMl: number): string {
  return String(volumMl / 1000).replace(".", ",");
}

/**
 * Mărimea de pe card: `9 L`, `12 × 0,5 L` sau, la ce nu e apă (volum 0),
 * `50 buc.`; goală la o singură bucată.
 */
export function formatMarime(volumMl: number, unitati: number, texte: { litru: string; bucati: string }): string {
  if (volumMl <= 0) return unitati > 1 ? `${unitati} ${texte.bucati}` : "";
  return `${unitati > 1 ? `${unitati} × ` : ""}${formatLitri(volumMl)} ${texte.litru}`;
}

/** Procentul de reducere dintre prețul vechi real și cel actual. */
export function procentReducere(pretVechi: number, pret: number): number {
  return pretVechi > pret ? Math.floor(((pretVechi - pret) * 100) / pretVechi) : 0;
}
