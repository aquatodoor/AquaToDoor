/**
 * Căile din site folosite ca destinație (redirecturi, înlocuitorul unei oferte,
 * bannere). Se verifică la salvare și încă o dată la servire.
 */
const BAZA = "http://site.invalid";

/**
 * Întoarce calea, gata de pus într-un antet (diacriticele codificate), dacă duce
 * sigur pe același domeniu; altfel `null`. Browserul
 * tratează „\” ca „/” și aruncă taburile și rândurile noi, deci „/\alt.md” sau
 * „/<tab>/alt.md” ar ajunge pe alt domeniu; la fel orice cale care, după
 * rezolvarea lui „..”, începe cu „//”.
 */
export function caleInterna(cale: string): string | null {
  if (!cale.startsWith("/") || /[\\\u0000-\u001f\u007f-\u009f]/.test(cale)) return null;
  try {
    const url = new URL(cale, BAZA);
    return url.origin === BAZA && !url.pathname.startsWith("//") ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}

/**
 * Forma canonică a unei căi cerute: litere mici, fără slash dublu sau final și
 * fără prefixul limbii implicite. Secvențele `%XX` rămân cum au venit, ca să nu
 * apară un redirect numai pentru felul în care a fost codificată adresa.
 */
export function caleCurata(cale: string, limbaImplicita = "ro"): string {
  const curata = cale
    .replace(/%[0-9A-Fa-f]{2}|[A-Z]/g, (gasit) => (gasit.length === 1 ? gasit.toLowerCase() : gasit))
    .replace(/\/{2,}/g, "/")
    .replace(new RegExp(`^(?:/${limbaImplicita}(?=/|$))+`), "")
    .replace(/\/+$/, "");
  return curata || "/";
}

/** Slugul din „Pagini” al unei rute fixe. */
export const slugPagina = (cale: string) => (cale === "/" ? "acasa" : cale.slice(1));

/**
 * Cheia din tabela de redirecturi, aceeași la salvare și la căutare: fără
 * domeniu și parametri, cu diacriticele decodificate, cu litere mici. Altfel o
 * adresă veche cu „ă” nu s-ar potrivi, fiindcă browserul o trimite ca `%C4%83`.
 */
export function cheieCale(text: string): string {
  let cale = text.trim().replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0];
  try {
    cale = decodeURIComponent(cale);
  } catch {
    // un „%” care nu e urmat de două cifre rămâne cum e
  }
  cale = cale.normalize("NFC").toLowerCase().replace(/\/{2,}/g, "/").replace(/\/+$/, "");
  return cale || "/";
}
