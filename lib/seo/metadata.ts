/**
 * Metadata comună tuturor paginilor: titlu, descriere, canonical absolut
 * (rezolvat cu `metadataBase` din layout), Open Graph, Twitter Card și, când
 * există traducere, `hreflang`.
 */
import type { Metadata } from "next";
import { rute, type DefinitieRuta, type IdRuta } from "@/config/rute";
import { site } from "@/config/site";
import { getDictionar } from "@/dictionare";
import type { Dictionar } from "@/dictionare/ro";
import { getSeoPagina } from "@/lib/date/pagini";
import { slugPagina } from "@/lib/cai";
import { limbaCurenta } from "@/lib/limba-curenta";
import { adresaImagineOg, dimensiuneOg, esteRutaCuImagine } from "@/lib/seo/imagine-og";
import { efectiv, textRuta } from "@/lib/seo/compune";
import { alternativeLimbi, caleInLimba } from "@/lib/seo/limbi";
import { numeSite } from "@/lib/seo/nume";
import { ogPagina } from "@/lib/seo/og-continut";

export type DatePagina = {
  /** Calea fără limbă, de exemplu `/produs/apa-9-l`. */
  cale: string;
  titlu: string;
  descriere: string;
  /** Adresa imaginii de distribuire, de la `adresaImagineOg`. */
  imagine: string;
  indexare?: boolean;
  /** Pentru pagini neindexabile: robotul poate urma linkurile. */
  urmarire?: boolean;
  /** În ce limbi, în afară de română, există pagina. */
  traduceri?: Record<string, boolean | undefined>;
  articol?: { publicat: string | null; modificat: string };
};

export async function metadataPagina({
  cale,
  titlu,
  descriere,
  imagine,
  indexare = true,
  urmarire = false,
  traduceri = {},
  articol,
}: DatePagina): Promise<Metadata> {
  // o pagină care nu se indexează nu primește canonical și nici alternative
  if (!indexare) return { title: titlu, description: descriere, robots: { index: false, follow: urmarire } };

  const cod = await limbaCurenta();
  const adresa = caleInLimba(cale, cod);
  const alternative = alternativeLimbi(cale, traduceri);
  const imagini = [{ url: imagine, ...dimensiuneOg, alt: titlu }];
  const comune = {
    title: titlu,
    description: descriere,
    url: adresa,
    siteName: numeSite(),
    locale: cod === "ru" ? "ru_MD" : "ro_MD",
    images: imagini,
  };
  return {
    title: titlu,
    description: descriere,
    alternates: { canonical: adresa, ...(alternative ? { languages: alternative } : {}) },
    openGraph: articol
      ? {
          ...comune,
          type: "article",
          ...(articol.publicat ? { publishedTime: articol.publicat } : {}),
          modifiedTime: articol.modificat,
        }
      : { ...comune, type: "website" },
    twitter: { card: "summary_large_image", title: titlu, description: descriere, images: imagini },
  };
}

/** Imaginea de rezervă din layout, pentru paginile fără imagine proprie. */
export function imaginiSociale(id: IdRuta, titlu: string): Metadata {
  return {
    openGraph: { images: [{ url: adresaImagineOg("pagina", id, ogPagina(titlu)), ...dimensiuneOg, alt: titlu }] },
    twitter: { card: "summary_large_image" },
  };
}

/** Metadata unei rute cu titlu fix. Ce e scris în panou (Pagini) are prioritate. */
export async function metadataRuta(id: keyof Dictionar["seo"]["pagini"] & IdRuta): Promise<Metadata> {
  const ruta: DefinitieRuta = rute[id];
  const dict = await getDictionar();
  if (!ruta.indexare) {
    return metadataPagina({ cale: ruta.cale, ...dict.seo.pagini[id], imagine: "", indexare: false, urmarire: ruta.urmarire });
  }

  return metadataPagina({
    cale: ruta.cale,
    ...efectiv(await getSeoPagina(slugPagina(ruta.cale), await limbaCurenta()), textRuta(id, dict)),
    imagine: esteRutaCuImagine(id) ? adresaImagineOg("pagina", id, ogPagina(dict.pagini[id])) : "",
    // paginile fixe au traducere odată cu dicționarul limbii
    traduceri: Object.fromEntries(site.limbi.active.map((cod) => [cod, true])),
  });
}
