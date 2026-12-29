import "server-only";
/**
 * Cu ce titlu și ce descriere apare fiecare pagină în rezultate, scrise în panou
 * sau compuse. Servește la refuzul dublurilor și la previzualizarea din panou.
 *
 * Comparația se face aici, literal: un filtru „fără majuscule” al bazei de date
 * tratează textul ca expresie regulată, deci parantezele l-ar strica.
 */
import type { Oferta, Prisma, Produs } from "@prisma/client";
import { rute, type IdRuta } from "@/config/rute";
import { ro } from "@/dictionare/ro";
import { slugPagina } from "@/lib/cai";
import {
  efectiv,
  textArticol,
  textCategorie,
  textCategorieBlog,
  textOferta,
  textProdus,
  textRuta,
  type TextSeo,
} from "@/lib/seo/compune";
import { curata } from "@/lib/seo/text";
import type { prisma } from "./client";
import { cuprins } from "./oferte";

export const colectiiSeo = ["produs", "categorie", "oferta", "articol", "categorieBlog", "paginaStatica"] as const;
export type ColectieSeo = (typeof colectiiSeo)[number];

export const areSeo = (model: string): model is ColectieSeo => (colectiiSeo as readonly string[]).includes(model);

type Doc = Record<string, unknown>;
export type PaginaSeo = TextSeo & {
  cheie: string;
  cale: string;
  indexabila: boolean;
  /** Există în panou, dar pe site adresa ei nu răspunde. */
  ascunsa: boolean;
};

const s = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown) => (typeof v === "number" ? v : 0);

/** Rutele fixe indexabile, după slugul lor din „Pagini”. */
const fixe = new Map(
  (Object.keys(rute) as IdRuta[])
    .filter((id) => rute[id].indexare && !rute[id].cale.includes("["))
    .map((id) => [slugPagina(rute[id].cale), id as keyof typeof ro.seo.pagini]),
);

/** `null` pentru un document care nu are pagină proprie. */
export function paginaSeo(colectie: ColectieSeo, doc: Doc, produse: Map<string, Produs>): PaginaSeo | null {
  const slug = s(doc.slug);
  const pagina = (cale: string, compus: TextSeo, indexabila = true, cheie = `${colectie}:${s(doc.id)}`) => ({
    cheie,
    cale,
    indexabila,
    ascunsa:
      colectie === "articol"
        ? doc.stare !== "PUBLICAT"
        : (colectie === "produs" || colectie === "categorie" || colectie === "oferta") && (!doc.publicat || Boolean(doc.retrasaLa)),
    ...efectiv(doc.seo as Parameters<typeof efectiv>[0], compus),
  });

  switch (colectie) {
    case "produs": {
      const p = {
        nume: s(doc.nume),
        volumMl: n(doc.volumMl),
        unitati: n(doc.unitati) || 1,
        pret: n(doc.pret),
        rezumat: s(doc.rezumat),
      };
      return pagina(`/produs/${slug}`, textProdus(p, ro));
    }
    case "categorie":
      return pagina(`/produse/${slug}`, textCategorie({ nume: s(doc.nume), introducere: s(doc.introducere) }, ro));
    case "oferta": {
      const oferta = doc as unknown as Oferta;
      const incheiata = Boolean(oferta.seTerminaLa && oferta.seTerminaLa <= new Date());
      const cuprinsul = cuprins({ ...oferta, produseIds: oferta.produseIds ?? [] }, produse);
      const compus = textOferta(
        {
          nume: s(doc.nume),
          rezumat: s(doc.rezumat),
          incheiata,
          include: cuprinsul.include,
          pretPentru: cuprinsul.pretPentru,
          pret: incheiata ? null : cuprinsul.pret,
          pretFaraOferta: incheiata ? null : cuprinsul.pretFaraOferta,
        },
        ro,
      );
      return pagina(`/oferte/${slug}`, compus, !oferta.retrasaLa && (!incheiata || Boolean(oferta.recurenta)));
    }
    case "articol":
      return pagina(`/blog/${slug}`, textArticol({ titlu: s(doc.titlu), rezumat: s(doc.rezumat) }, ro));
    case "categorieBlog":
      return pagina(`/blog/categorie/${slug}`, textCategorieBlog({ nume: s(doc.nume), introducere: s(doc.introducere) }, ro));
    case "paginaStatica": {
      const id = fixe.get(slug);
      return id ? pagina(rute[id].cale, textRuta(id, ro), true, `pagina:${slug}`) : null;
    }
  }
}

type Db = Prisma.TransactionClient | typeof prisma;

export async function produseDupaId(db: Db) {
  return new Map((await db.produs.findMany()).map((p) => [p.id, p]));
}

async function toatePaginile(db: Db, produse: Map<string, Produs>) {
  // pe rând: într-o tranzacție, citirile paralele nu sunt sigure
  const docuri: [ColectieSeo, Doc[]][] = [
    ["produs", [...produse.values()]],
    ["categorie", await db.categorie.findMany()],
    ["oferta", await db.oferta.findMany()],
    ["articol", await db.articol.findMany()],
    ["categorieBlog", await db.categorieBlog.findMany()],
  ];
  const dinPagini = await db.paginaStatica.findMany();
  docuri.push(["paginaStatica", [...fixe.keys()].map((slug) => dinPagini.find((p) => p.slug === slug) ?? { slug })]);
  return docuri.flatMap(([colectie, lista]) => lista.flatMap((doc) => paginaSeo(colectie, doc, produse) ?? []));
}

const normal = (text: string) => curata(text).normalize("NFC").toLocaleLowerCase("ro").replaceAll("ş", "ș").replaceAll("ţ", "ț");

/**
 * Textele pe care salvarea le-ar schimba în unele deja folosite de altă pagină.
 * Cele neschimbate nu se verifică: o dublură veche nu blochează alte modificări.
 */
export async function textDublat(db: Db, colectie: ColectieSeo, vechi: Doc | null, nou: Doc) {
  const produse = await produseDupaId(db);
  const acum = paginaSeo(colectie, nou, produse);
  if (!acum?.indexabila) return [];
  // o pagină fixă fără înregistrare avea deja textele din dicționar
  const anterior = vechi ?? (colectie === "paginaStatica" ? { slug: nou.slug } : null);
  const inainte = anterior && paginaSeo(colectie, anterior, produse);
  const schimbate = (["titlu", "descriere"] as const).filter(
    (camp) => !inainte?.indexabila || normal(inainte[camp]) !== normal(acum[camp]),
  );
  if (!schimbate.length) return [];

  const altele = (await toatePaginile(db, produse)).filter((p) => p.indexabila && p.cheie !== acum.cheie);
  return schimbate.flatMap((camp) => {
    const alta = altele.find((p) => normal(p[camp]) === normal(acum[camp]));
    const scris = Boolean((nou.seo as Record<string, unknown> | null | undefined)?.[camp]);
    return alta ? [{ camp, cale: alta.cale, ascunsa: alta.ascunsa, scris }] : [];
  });
}
