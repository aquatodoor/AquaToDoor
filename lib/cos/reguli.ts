/** Limitele coșului, adunarea și curățarea liniilor; folosite pe ambele părți. */
import { tiparSlug } from "@/config/rute";

export const MAXIM_LINII = 40;
export const MAXIM_BUCATI = 999;
/** Câte bucăți intră într-o comandă de pe site; peste, se comandă la telefon. */
export const MAXIM_COMANDA = 200;

export type LinieCerere = { slug: string; cantitate: number };

export function cuAdaugare(linii: LinieCerere[], slug: string, cantitate: number): LinieCerere[] {
  const exista = linii.some((l) => l.slug === slug);
  const noi = exista
    ? linii.map((l) => (l.slug === slug ? { slug, cantitate: Math.min(MAXIM_BUCATI, l.cantitate + cantitate) } : l))
    : [...linii, { slug, cantitate: Math.min(MAXIM_BUCATI, cantitate) }];
  return noi.slice(-MAXIM_LINII);
}

/**
 * Ce se păstrează din liniile citite din browser, unde poate fi orice: numai
 * cele pe care serverul le primește. Dublurile se adună.
 */
export function curataLinii(salvate: unknown): LinieCerere[] {
  if (!Array.isArray(salvate)) return [];
  const cantitati = new Map<string, number>();
  for (const linie of salvate as unknown[]) {
    if (typeof linie !== "object" || !linie) continue;
    const { slug, cantitate } = linie as Partial<LinieCerere>;
    if (typeof slug !== "string" || !tiparSlug.test(slug)) continue;
    if (typeof cantitate !== "number" || !Number.isInteger(cantitate) || cantitate < 1 || cantitate > MAXIM_BUCATI) continue;
    cantitati.set(slug, Math.min(MAXIM_BUCATI, (cantitati.get(slug) ?? 0) + cantitate));
  }
  return [...cantitati].slice(-MAXIM_LINII).map(([slug, cantitate]) => ({ slug, cantitate }));
}
