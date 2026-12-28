/**
 * Pregătirea pentru `hreflang` (docs/arhitectura.md, 3.2): alternativele apar
 * numai când limba e activă și pagina are traducere. Acum e activă doar româna,
 * deci nu se emite nimic. Fără importuri cu alias, ca testele să îl ruleze direct.
 */
import { site } from "../../config/site.ts";

/** Adresa unei pagini într-o limbă; limba implicită nu are prefix. */
export function caleInLimba(cale: string, limba: string, implicita = site.limbi.implicita): string {
  if (limba === implicita) return cale;
  return `/${limba}${cale === "/" ? "" : cale}`;
}

/**
 * `traduse` spune în ce limbi există pagina, în afară de cea implicită.
 * Întoarce `undefined` când nu există nicio traducere publicabilă.
 */
export function alternativeLimbi(
  cale: string,
  traduse: Record<string, boolean | undefined>,
  active: readonly string[] = site.limbi.active,
  implicita = site.limbi.implicita,
): Record<string, string> | undefined {
  const alte = active.filter((limba) => limba !== implicita && traduse[limba]);
  if (!alte.length) return undefined;
  return {
    ...Object.fromEntries([implicita, ...alte].map((limba) => [limba, caleInLimba(cale, limba, implicita)])),
    "x-default": cale,
  };
}
