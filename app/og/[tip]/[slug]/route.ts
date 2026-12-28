/**
 * Imaginile paginilor din date. Se cer la nevoie: desenul este în cache după
 * conținut, iar o adresă inventată primește 404 fără să scrie ceva pe disc.
 */
import { ro } from "@/dictionare/ro";
import { getArticol, getCategorieBlog } from "@/lib/date/articole";
import { getCategorie } from "@/lib/date/categorii";
import { getOferta } from "@/lib/date/oferte";
import { getProdus, listaProduse } from "@/lib/date/produse";
import { inexistent } from "@/lib/http/inexistent";
import { raspunsOg } from "@/lib/seo/deseneaza-og";
import { ogArticol, ogCategorie, ogOferta, ogProdus, ogTema, type ContinutOg } from "@/lib/seo/og-continut";
import type { TipImagine } from "@/config/rute";

const surse: Record<TipImagine, (slug: string) => Promise<ContinutOg | null>> = {
  produs: async (slug) => {
    const produs = await getProdus(slug);
    return produs && ogProdus(produs, ro);
  },
  categorie: async (slug) => {
    const categorie = await getCategorie(slug);
    return categorie && ogCategorie(categorie, await listaProduse(slug));
  },
  oferta: async (slug) => {
    const oferta = await getOferta(slug);
    return oferta && ogOferta(oferta);
  },
  articol: async (slug) => {
    const articol = await getArticol(slug);
    return articol && ogArticol(articol);
  },
  tema: async (slug) => {
    const categorie = await getCategorieBlog(slug);
    return categorie && ogTema(categorie);
  },
};

export async function GET(_cerere: Request, { params }: RouteContext<"/og/[tip]/[slug]">) {
  const { tip, slug } = await params;
  const continut = Object.hasOwn(surse, tip) ? await surse[tip as TipImagine](slug) : null;
  return continut ? raspunsOg(continut) : inexistent();
}
