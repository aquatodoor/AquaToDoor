import "server-only";
/**
 * Ofertele de pe site (docs/arhitectura.md, 3.7). Prețul unei oferte este
 * calculat cu aceeași funcție ca al comenzii, pe un coș cu exact ce cuprinde.
 */
import type { Oferta, Produs } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { calculeazaCos, type OfertaCalcul } from "@/lib/preturi/calcul";
import { formatData } from "@/lib/timp";
import { prisma } from "./client";
import { filtruOferteActive } from "./tranzactii";

/** Cât cuprinde o ofertă și cât costă. `pret` lipsește când nu e un preț de afișat. */
export function cuprins(oferta: Oferta, produse: Map<string, Produs>) {
  const cantitati = new Map<string, number>();
  for (const id of oferta.produseIds) cantitati.set(id, (cantitati.get(id) ?? 0) + 1);
  if (oferta.tip === "CUMPERI_X_PRIMESTI_Y") {
    const bucati = (oferta.cumperi ?? 1) + (oferta.primesti ?? 1);
    for (const id of cantitati.keys()) cantitati.set(id, bucati);
  }
  // un produs ascuns din magazin face oferta necumpărabilă: fără preț
  const complet = [...cantitati.keys()].every((id) => produse.get(id)?.publicat);
  const linii = [...cantitati]
    .map(([produsId, cantitate]) => ({ produsId, cantitate }))
    .filter((l) => produse.has(l.produsId));
  const include = linii.map((l) => `${l.cantitate} × ${produse.get(l.produsId)!.nume}`);
  const primulProdus = complet && linii.length ? produse.get(linii[0].produsId)!.slug : null;
  if (!complet || !linii.length) return { include, primulProdus, pret: null, pretFaraOferta: null };

  // la „cumperi X, primești Y” prețul arătat este al unui singur produs din listă
  const alese = oferta.tip === "CUMPERI_X_PRIMESTI_Y" ? linii.slice(0, 1) : linii;
  const calcul = calculeazaCos({ linii: alese, produse, oferte: [oferta as OfertaCalcul] });
  const lista = calcul.linii.reduce((s, l) => s + l.pretLista * l.cantitate, 0);
  const pret = calcul.subtotal - calcul.reducere;
  return { include, primulProdus, pret, pretFaraOferta: lista > pret ? lista : null };
}

async function prezinta(oferte: Oferta[]) {
  const ids = [...new Set(oferte.flatMap((o) => o.produseIds))];
  const produse = new Map((await prisma.produs.findMany({ where: { id: { in: ids } } })).map((p) => [p.id, p]));
  return oferte.map((o) => ({
    slug: o.slug,
    nume: o.nume,
    ...cuprins(o, produse),
    incepeLa: formatData(o.incepeLa),
    seTerminaLa: o.seTerminaLa ? formatData(o.seTerminaLa) : null,
    conditii: o.conditii,
    imagine: o.imagine ?? produse.get(o.produseIds[0])?.imagini[0] ?? null,
    esteTest: o.esteTest,
  }));
}

export async function listaOferte() {
  "use cache";
  cacheLife("oferte");
  cacheTag("tot", "oferte", "produse");
  const oferte = await prisma.oferta.findMany({
    where: filtruOferteActive(new Date()),
    orderBy: [{ ordine: "asc" }, { incepeLa: "desc" }],
  });
  return prezinta(oferte);
}

/**
 * Prețul unei bucăți cu cea mai bună ofertă activă, numai pentru produsele la
 * care oferta îl schimbă. Același calcul ca în coș, ca suma de pe card să fie
 * cea care ajunge în coș.
 */
export async function preturiCuOferta() {
  "use cache";
  cacheLife("oferte");
  cacheTag("tot", "oferte", "produse");
  const [oferte, produse] = await Promise.all([
    prisma.oferta.findMany({ where: filtruOferteActive(new Date()) }),
    prisma.produs.findMany({ where: { publicat: true } }),
  ]);
  const dupaId = new Map(produse.map((p) => [p.id, p]));
  return Object.fromEntries(
    produse.flatMap((p) => {
      const { linii } = calculeazaCos({ linii: [{ produsId: p.id, cantitate: 1 }], produse: dupaId, oferte: oferte as OfertaCalcul[] });
      const { pretUnitar, ofertaNume } = linii[0];
      return pretUnitar < p.pret ? [[p.slug, { pret: pretUnitar, oferta: ofertaNume }] as const] : [];
    }),
  );
}

/**
 * Numele ofertelor active, pentru subsol. Are profilul lui: subsolul e pe toate
 * paginile, iar cel al ofertelor le-ar face pe toate să expire după o oră.
 */
export async function oferteNavigatie() {
  "use cache";
  cacheLife("navigatie");
  cacheTag("tot", "oferte", "produse");
  const oferte = await prisma.oferta.findMany({
    where: filtruOferteActive(new Date()),
    orderBy: [{ ordine: "asc" }, { incepeLa: "desc" }],
    select: { slug: true, nume: true, produseIds: true },
    take: 8,
  });
  const vandute = new Set(
    (await prisma.produs.findMany({ where: { publicat: true }, select: { id: true } })).map((p) => p.id),
  );
  // ca în listă: o ofertă cu un produs ascuns nu se poate cumpăra
  return oferte
    .filter((o) => o.produseIds.every((id) => vandute.has(id)))
    .slice(0, 4)
    .map(({ slug, nume }) => ({ slug, nume }));
}

/** Toate ofertele publicate, și cele încheiate sau programate: adresele care pot exista. */
async function sluguriOferte() {
  "use cache";
  cacheLife("oferte");
  cacheTag("tot", "oferte");
  const oferte = await prisma.oferta.findMany({ where: { publicat: true }, select: { slug: true } });
  return oferte.map((o) => o.slug);
}

/**
 * `null` pentru o ofertă inexistentă, nepublicată, programată sau retrasă. Cea
 * încheiată rămâne pe pagină, fără preț; dacă nu revine, nu se indexează.
 */
export async function getOferta(slug: string) {
  // în cache intră numai slugurile publicate, nu orice scrie un vizitator în adresă
  if (!(await sluguriOferte()).includes(slug)) return null;
  return citesteOferta(slug);
}

async function citesteOferta(slug: string) {
  "use cache";
  cacheLife("oferte");
  cacheTag("tot", "oferte", "produse", `oferta:${slug}`);
  const oferta = await prisma.oferta.findFirst({ where: { slug, publicat: true } });
  const acum = new Date();
  if (!oferta || oferta.retrasaLa || oferta.incepeLa > acum) return null;
  const incheiata = Boolean(oferta.seTerminaLa && oferta.seTerminaLa <= acum);
  const [prezentata] = await prezinta([oferta]);
  return {
    ...prezentata,
    ...(incheiata ? { pret: null, pretFaraOferta: null } : {}),
    rezumat: oferta.rezumat,
    continut: oferta.continut,
    seo: oferta.seo,
    ru: Boolean(oferta.ru?.publicat),
    incheiata,
    indexabila: !incheiata || oferta.recurenta,
  };
}

export type OfertaPublica = Awaited<ReturnType<typeof listaOferte>>[number];
