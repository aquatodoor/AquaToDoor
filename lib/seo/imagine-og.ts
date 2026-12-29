import { ruteCuImagine, type IdRuta, type TipImagine } from "@/config/rute";
import { amprentaTema, amprentaText } from "@/lib/culoare";
import type { ContinutOg } from "@/lib/seo/og-continut";

export const dimensiuneOg = { width: 1200, height: 630 };

/** Se mărește când se schimbă desenul din componente/grafica/ImagineOg.tsx. */
const VERSIUNE_DESEN = 5;

export function esteRutaCuImagine(id: string): id is IdRuta {
  return (ruteCuImagine as string[]).includes(id);
}

/**
 * Amprenta temei și a conținutului schimbă adresa, deci rețelele sociale și
 * cache-urile nu păstrează culori, titluri sau fotografii vechi.
 */
export const adresaImagineOg = (tip: "pagina" | TipImagine, slug: string, continut: ContinutOg) =>
  `/og/${tip}/${slug}?v=${amprentaTema()}-${amprentaText(JSON.stringify([VERSIUNE_DESEN, continut]))}`;
