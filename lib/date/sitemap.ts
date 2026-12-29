import "server-only";
/**
 * Adresele indexabile, cu data ultimei modificări reale și cu imaginile lor
 * (docs/arhitectura.md, 3.1). O pagină fără o dată cunoscută nu primește una.
 */
import { cacheLife, cacheTag } from "next/cache";
import { rute, type DefinitieRuta, type IdRuta } from "@/config/rute";
import { slugPagina } from "@/lib/cai";
import { urlFisier } from "@/lib/stocare/url";
import { prisma } from "./client";
import { articolInLimba, categorieBlogInLimba, categorieInLimba, ofertaInLimba, produsInLimba } from "./traducere";

export type IntrareSitemap = {
  cale: string;
  modificat: string | null;
  imagini: string[];
  /** Există și în rusă. */
  ru: boolean;
};

const ultima = (...date: (Date | null | undefined)[]) => {
  const momente = date.filter((d): d is Date => Boolean(d)).map((d) => d.getTime());
  return momente.length ? new Date(Math.max(...momente)).toISOString() : null;
};

const imagini = (...chei: (string | null | undefined)[]) => [
  ...new Set(chei.filter((c): c is string => Boolean(c)).map(urlFisier)),
];

export async function intrariSitemap(): Promise<IntrareSitemap[]> {
  "use cache";
  // ofertele încep și se termină singure, deci lista se reface des
  cacheLife("oferte");
  cacheTag("tot", "produse", "categorii", "oferte", "articole", "pagini");

  const acum = new Date();
  const [produse, categorii, toateOfertele, articole, categoriiBlog, pagini] = await Promise.all([
    prisma.produs.findMany({ where: { publicat: true }, orderBy: { slug: "asc" } }),
    prisma.categorie.findMany({ where: { publicat: true }, orderBy: { ordine: "asc" } }),
    prisma.oferta.findMany({ where: { publicat: true }, orderBy: { slug: "asc" } }),
    prisma.articol.findMany({ where: { stare: "PUBLICAT" }, orderBy: { publicatLa: "desc" } }),
    prisma.categorieBlog.findMany({ orderBy: { slug: "asc" } }),
    prisma.paginaStatica.findMany(),
  ]);
  // în sitemap: ofertele active și cele încheiate care revin
  const oferte = toateOfertele.filter(
    (o) => !o.retrasaLa && o.incepeLa <= acum && (!o.seTerminaLa || o.seTerminaLa > acum || o.recurenta),
  );

  // aceleași condiții ca ale paginilor (traducere.ts)
  const tradusCategorii = new Set(categoriiBlog.filter((c) => categorieBlogInLimba(c, "ru")).map((c) => c.id));
  const rusesti = {
    produse: new Set(produse.filter((p) => produsInLimba(p, "ru")).map((p) => p.id)),
    articole: new Set(articole.filter((a) => articolInLimba(a, "ru") && tradusCategorii.has(a.categorieId)).map((a) => a.id)),
  };

  const actualizate = (lista: { actualizatLa: Date }[]) => lista.map((e) => e.actualizatLa);
  const listari: Partial<Record<IdRuta, string | null>> = {
    acasa: ultima(...actualizate([...produse, ...categorii, ...oferte, ...articole])),
    produse: ultima(...actualizate([...produse, ...categorii])),
    oferte: ultima(...actualizate(oferte)),
    blog: ultima(...actualizate(articole)),
  };

  const fixe = (Object.keys(rute) as IdRuta[])
    .map((id) => ({ id, ruta: rute[id] as DefinitieRuta }))
    .filter(({ ruta }) => ruta.sitemap && !ruta.cale.includes("["))
    .map(({ id, ruta }) => {
      const pagina = pagini.find((p) => p.slug === slugPagina(ruta.cale));
      const listare = listari[id];
      return {
        cale: ruta.cale,
        // o listare se schimbă și odată cu ce cuprinde, nu doar cu textele ei din panou
        modificat: ultima(pagina?.actualizatLa, listare ? new Date(listare) : null),
        imagini: [],
        ru: true,
      };
    });

  return [
    ...fixe,
    ...categorii.map((c) => {
      const ale = produse.filter((p) => p.categorieId === c.id);
      return {
        cale: `${rute.produse.cale}/${c.slug}`,
        modificat: ultima(c.actualizatLa, ...actualizate(ale)),
        imagini: imagini(c.imagine?.cheie, ...ale.map((p) => p.imagini[0]?.cheie)),
        ru: Boolean(categorieInLimba(c, "ru")),
      };
    }),
    ...produse.map((p) => ({
      cale: `/produs/${p.slug}`,
      modificat: ultima(p.actualizatLa),
      imagini: imagini(...p.imagini.map((i) => i.cheie)),
      ru: rusesti.produse.has(p.id),
    })),
    ...oferte.map((o) => ({
      cale: `${rute.oferte.cale}/${o.slug}`,
      modificat: ultima(o.actualizatLa),
      imagini: imagini(o.imagine?.cheie),
      ru: Boolean(ofertaInLimba(o, "ru")) && o.produseIds.every((id) => rusesti.produse.has(id)),
    })),
    ...articole.map((a) => ({
      cale: `${rute.blog.cale}/${a.slug}`,
      modificat: ultima(a.actualizatLa),
      imagini: imagini(a.imagine?.cheie),
      ru: rusesti.articole.has(a.id),
    })),
    ...categoriiBlog.flatMap((c) => {
      const ale = articole.filter((a) => a.categorieId === c.id);
      // o categorie fără articole nu se indexează
      if (!ale.length) return [];
      return {
        cale: `${rute.blog.cale}/categorie/${c.slug}`,
        modificat: ultima(...actualizate(ale)),
        imagini: [],
        ru: Boolean(categorieBlogInLimba(c, "ru")) && ale.some((a) => rusesti.articole.has(a.id)),
      };
    }),
  ];
}
