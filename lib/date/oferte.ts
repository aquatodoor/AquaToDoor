import "server-only";
/**
 * Ofertele de pe site (docs/arhitectura.md, 3.7). Prețul unei oferte este
 * calculat cu aceeași funcție ca al comenzii, pe un coș cu exact ce cuprinde.
 */
import type { Oferta, Produs } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { calculeazaCos, type OfertaCalcul } from "@/lib/preturi/calcul";
import { tablouPret } from "@/lib/preturi/produs";
import { formatData } from "@/lib/timp";
import { prisma } from "./client";
import { calculeazaDisponibilitate } from "./stoc";
import { filtruOferteActive } from "./tranzactii";
import { ru } from "@/dictionare/ru";
import { ofertaInLimba, produsInLimba, type Limba } from "./traducere";

/** Câte bucăți din fiecare produs cumpără cineva ca să primească oferta. */
function cantitatiOferta(oferta: Oferta) {
  const cantitati = new Map<string, number>();
  for (const id of oferta.produseIds) cantitati.set(id, (cantitati.get(id) ?? 0) + 1);
  if (oferta.tip === "CUMPERI_X_PRIMESTI_Y") {
    const bucati = (oferta.cumperi ?? 1) + (oferta.primesti ?? 1);
    for (const id of cantitati.keys()) cantitati.set(id, bucati);
  }
  return cantitati;
}

/** Cât cuprinde o ofertă și cât costă. `pret` lipsește când nu e un preț de afișat. */
export function cuprins(oferta: Oferta, produse: Map<string, Produs>) {
  const cantitati = cantitatiOferta(oferta);
  // un produs ascuns din magazin face oferta necumpărabilă: fără preț
  const complet = [...cantitati.keys()].every((id) => produse.get(id)?.publicat);
  const linii = [...cantitati]
    .map(([produsId, cantitate]) => ({ produsId, cantitate }))
    .filter((l) => produse.has(l.produsId));
  const include = linii.map((l) => `${l.cantitate} × ${produse.get(l.produsId)!.nume}`);
  const primulProdus = complet && linii.length ? produse.get(linii[0].produsId)!.slug : null;
  if (!complet || !linii.length) return { include, primulProdus, pret: null, pretFaraOferta: null, pretPentru: null };

  // la „cumperi X, primești Y” prețul arătat este al unui singur produs din listă
  const alese = oferta.tip === "CUMPERI_X_PRIMESTI_Y" ? linii.slice(0, 1) : linii;
  const calcul = calculeazaCos({ linii: alese, produse, oferte: [oferta as OfertaCalcul] });
  const lista = calcul.linii.reduce((s, l) => s + l.pretLista * l.cantitate, 0);
  const pret = calcul.subtotal - calcul.reducere;
  // pe mai multe produse, prețul nu este al întregii liste și trebuie spus al cui e
  const pretPentru = alese.length < linii.length ? include[0] : null;
  return { include, primulProdus, pret, pretFaraOferta: lista > pret ? lista : null, pretPentru };
}

/** Un rând de cumpărare: produsul, cantitatea cerută de ofertă și suma lor. */
function randuri(oferta: Oferta, produse: Map<string, Produs>, stoc: Map<string, boolean>) {
  return [...cantitatiOferta(oferta)].flatMap(([id, cantitate]) => {
    const p = produse.get(id);
    if (!p?.publicat) return [];
    const calcul = calculeazaCos({ linii: [{ produsId: id, cantitate }], produse, oferte: [oferta as OfertaCalcul] });
    return [
      {
        slug: p.slug,
        nume: p.nume,
        volumMl: p.volumMl,
        unitati: p.unitati,
        cantitate,
        pret: calcul.subtotal - calcul.reducere,
        pretLista: p.pret * cantitate,
        inStoc: stoc.get(id) ?? false,
        imagine: p.imagini[0] ?? null,
      },
    ];
  });
}

/** `oferte` sunt deja în limba cerută; una cu un produs netradus nu se arată. */
async function prezinta(oferte: Oferta[], limba: Limba) {
  const ids = [...new Set(oferte.flatMap((o) => o.produseIds))];
  const gasite = await prisma.produs.findMany({ where: { id: { in: ids } } });
  const produse = new Map(gasite.flatMap((p) => produsInLimba(p, limba) ?? []).map((p) => [p.id, p]));
  const stoc = new Map((await calculeazaDisponibilitate(gasite)).map((p) => [p.id, p.inStoc]));
  const netraduse = new Set(gasite.filter((p) => !produse.has(p.id)).map((p) => p.id));
  return oferte.filter((o) => !o.produseIds.some((id) => netraduse.has(id))).map((o) => ({
    id: o.id,
    slug: o.slug,
    tip: o.tip,
    produse: randuri(o, produse, stoc),
    /** Momentul la care dispare și de pe o pagină deja primită de browser. */
    expiraLa: o.seTerminaLa?.getTime() ?? null,
    nume: o.nume,
    ...cuprins(o, produse),
    incepeLa: formatData(o.incepeLa, limba),
    seTerminaLa: o.seTerminaLa ? formatData(o.seTerminaLa, limba) : null,
    conditii: o.conditii,
    imagine: o.imagine ?? produse.get(o.produseIds[0])?.imagini[0] ?? null,
    esteTest: o.esteTest,
  }));
}

export async function listaOferte(limba: Limba = "ro") {
  "use cache";
  cacheLife("oferte");
  cacheTag("tot", "oferte", "produse");
  const oferte = await prisma.oferta.findMany({
    where: filtruOferteActive(new Date()),
    orderBy: [{ ordine: "asc" }, { incepeLa: "desc" }],
  });
  return prezinta(oferte.flatMap((o) => ofertaInLimba(o, limba) ?? []), limba);
}

/**
 * Prețul unei bucăți cu cea mai bună ofertă activă, numai pentru produsele la
 * care oferta îl schimbă. Același calcul ca în coș, ca suma de pe card să fie
 * cea care ajunge în coș.
 */
export async function preturiCuOferta(limba: Limba = "ro") {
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
      const { pretUnitar, ofertaId } = linii[0];
      // prețul se aplică în orice limbă; numele netradus nu se arată
      const aplicata = oferte.find((o) => o.id === ofertaId);
      const ofertaNume = limba === "ro" ? linii[0].ofertaNume : (aplicata && ofertaInLimba(aplicata, limba)?.nume) || ru.componente.oferta.fel;
      // de la momentul acesta, o pagină deja primită de browser arată prețul întreg
      const expiraLa = oferte.find((o) => o.id === ofertaId)?.seTerminaLa?.getTime() ?? null;
      return pretUnitar < p.pret ? [[p.slug, { pret: pretUnitar, oferta: ofertaNume, expiraLa }] as const] : [];
    }),
  );
}

/**
 * Cât costă un produs la fiecare cantitate și ce oferte active îl cuprind.
 * Se cheamă numai cu un produs care există (vezi getProdus).
 */
export async function pretProdus(slug: string, limba: Limba = "ro") {
  "use cache";
  cacheLife("oferte");
  cacheTag("tot", "oferte", "produse", `produs:${slug}`);
  const produs = await prisma.produs.findFirst({ where: { slug, publicat: true } });
  if (!produs) return null;
  const [oferte, vandute] = await Promise.all([
    prisma.oferta.findMany({ where: filtruOferteActive(new Date()), orderBy: [{ ordine: "asc" }, { incepeLa: "desc" }] }),
    prisma.produs.findMany({ where: { publicat: true }, select: { id: true } }),
  ]);
  const inMagazin = new Set(vandute.map((p) => p.id));
  // ca în listă: o ofertă cu un produs ascuns nu se poate cumpăra
  const cuEl = oferte.filter((o) => o.produseIds.includes(produs.id) && o.produseIds.every((id) => inMagazin.has(id)));
  const legaturi = (lista: typeof cuEl) => lista.flatMap((o) => ofertaInLimba(o, limba) ?? []).map(({ slug, nume }) => ({ slug, nume }));
  // cea mai apropiată încheiere a unei oferte cu acest produs și cum arată prețul după ea
  const sfarsituri = oferte.flatMap((o) => (o.seTerminaLa && o.produseIds.includes(produs.id) ? [o.seTerminaLa.getTime()] : []));
  const expiraLa = sfarsituri.length ? Math.min(...sfarsituri) : null;
  const ramane = (o: (typeof oferte)[number]) => !o.seTerminaLa || o.seTerminaLa.getTime() > expiraLa!;
  return {
    ...tablouPret(produs, oferte as OfertaCalcul[]),
    oferte: legaturi(cuEl),
    dupa: expiraLa && { expiraLa, ...tablouPret(produs, oferte.filter(ramane) as OfertaCalcul[]), oferte: legaturi(cuEl.filter(ramane)) },
  };
}

/**
 * Numele ofertelor active, pentru subsol. Are profilul lui: subsolul e pe toate
 * paginile, iar cel al ofertelor le-ar face pe toate să expire după o oră.
 */
export async function oferteNavigatie(limba: Limba = "ro") {
  "use cache";
  cacheLife("navigatie");
  cacheTag("tot", "oferte", "produse");
  const oferte = await prisma.oferta.findMany({
    where: filtruOferteActive(new Date()),
    orderBy: [{ ordine: "asc" }, { incepeLa: "desc" }],
    take: 8,
  });
  const vandute = new Set(
    (await prisma.produs.findMany({ where: { publicat: true } })).flatMap((p) => produsInLimba(p, limba)?.id ?? []),
  );
  // ca în listă: o ofertă cu un produs ascuns nu se poate cumpăra
  return oferte
    .flatMap((o) => ofertaInLimba(o, limba) ?? [])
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
export async function getOferta(slug: string, limba: Limba = "ro") {
  // în cache intră numai slugurile publicate, nu orice scrie un vizitator în adresă
  if (!(await sluguriOferte()).includes(slug)) return null;
  return citesteOferta(slug, limba);
}

async function citesteOferta(slug: string, limba: Limba) {
  "use cache";
  cacheLife("oferte");
  cacheTag("tot", "oferte", "produse", `oferta:${slug}`);
  const gasita = await prisma.oferta.findFirst({ where: { slug, publicat: true } });
  const oferta = gasita && ofertaInLimba(gasita, limba);
  const acum = new Date();
  if (!oferta || oferta.retrasaLa || oferta.incepeLa > acum) return null;
  const incheiata = Boolean(oferta.seTerminaLa && oferta.seTerminaLa <= acum);
  const [prezentata] = await prezinta([oferta], limba);
  if (!prezentata) return null;
  const [inRusa] = ofertaInLimba(gasita!, "ru") ? await prezinta([ofertaInLimba(gasita!, "ru")!], "ru") : [];
  return {
    ...prezentata,
    ...(incheiata ? { pret: null, pretFaraOferta: null } : {}),
    rezumat: oferta.rezumat,
    continut: oferta.continut,
    seo: oferta.seo,
    ru: Boolean(inRusa),
    incheiata,
    indexabila: !incheiata || oferta.recurenta,
  };
}

/** Dacă între cele două momente a început ori s-a încheiat vreo ofertă sau vreun banner. */
export async function schimbariDeProgram(de: Date, panaLa: Date) {
  const inInterval = { gt: de, lte: panaLa };
  const where = { publicat: true, OR: [{ incepeLa: inInterval }, { seTerminaLa: inInterval }] };
  const [oferte, bannere] = await Promise.all([prisma.oferta.count({ where }), prisma.banner.count({ where })]);
  return oferte + bannere;
}

export type OfertaPublica = Awaited<ReturnType<typeof listaOferte>>[number];
