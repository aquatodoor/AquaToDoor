/**
 * Metadata paginilor făcute din date. Textele scrise în panou au prioritate;
 * când lipsesc, titlul și descrierea se compun din datele reale ale paginii.
 */
import type { Metadata } from "next";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import type { ProdusLista } from "@/lib/date/in-limba";
import { efectiv, textArticol, textCategorie, textCategorieBlog, textOferta, textProdus } from "@/lib/seo/compune";
import { adresaImagineOg } from "@/lib/seo/imagine-og";
import { metadataPagina } from "@/lib/seo/metadata";
import {
  ogArticol,
  ogCategorie,
  ogOferta,
  ogProdus,
  ogTema,
  type Articol,
  type Categorie,
  type CategorieBlog,
  type Oferta,
  type Produs,
} from "@/lib/seo/og-continut";

export async function metadataNegasit(): Promise<Metadata> {
  return { title: (await getDictionar()).negasit.titlu };
}

export async function metadataProdus(p: Produs) {
  const dict = await getDictionar();
  return metadataPagina({
    cale: `/produs/${p.slug}`,
    ...efectiv(p.seo, textProdus(p, dict)),
    imagine: adresaImagineOg("produs", p.slug, ogProdus(p, dict)),
    traduceri: { ru: p.ru },
  });
}

export async function metadataCategorie(c: Categorie, produse: ProdusLista[]) {
  const dict = await getDictionar();
  return metadataPagina({
    cale: `${rute.produse.cale}/${c.slug}`,
    ...efectiv(c.seo, textCategorie(c, dict)),
    imagine: adresaImagineOg("categorie", c.slug, ogCategorie(c, produse)),
    traduceri: { ru: c.ru },
  });
}

export async function metadataOferta(o: Oferta) {
  const dict = await getDictionar();
  return metadataPagina({
    cale: `${rute.oferte.cale}/${o.slug}`,
    ...efectiv(o.seo, textOferta(o, dict)),
    imagine: adresaImagineOg("oferta", o.slug, ogOferta(o)),
    // o ofertă încheiată care nu revine nu are ce căuta în rezultate
    indexare: o.indexabila,
    urmarire: true,
    traduceri: { ru: o.ru },
  });
}

export async function metadataArticol(a: Articol) {
  const dict = await getDictionar();
  return metadataPagina({
    cale: `${rute.blog.cale}/${a.slug}`,
    ...efectiv(a.seo, textArticol(a, dict)),
    imagine: adresaImagineOg("articol", a.slug, ogArticol(a)),
    articol: { publicat: a.publicatLa, modificat: a.actualizatLa },
    traduceri: { ru: a.ru },
  });
}

/** O categorie de blog fără articole nu se indexează (docs/arhitectura.md, 3.1). */
export async function metadataCategorieBlog(c: CategorieBlog, areArticole: boolean) {
  const dict = await getDictionar();
  return metadataPagina({
    cale: `${rute.blog.cale}/categorie/${c.slug}`,
    ...efectiv(c.seo, textCategorieBlog(c, dict)),
    imagine: adresaImagineOg("tema", c.slug, ogTema(c)),
    indexare: areArticole,
    urmarire: true,
    traduceri: { ru: c.ru },
  });
}
