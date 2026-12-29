"use client";
/**
 * Coșul din browser: ce și cât (în `localStorage`) plus totalul primit de la
 * server. Browserul nu socotește prețuri. Toate schimbările trec pe rând prin
 * aceeași coadă, iar detaliile (rândurile, sumele, livrarea) stau în memorie.
 */
import { useSyncExternalStore } from "react";
import { comert, trimite } from "@/lib/analiza/client";
import type { CosSocotit } from "@/lib/date/cos";
import { calculeazaCosPublic } from "./actiuni";
import { cuAdaugare, curataLinii, type LinieCerere } from "./reguli";

export type Cos = {
  linii: LinieCerere[];
  /** Bani: produsele cu reducerile scăzute și garanția ambalajului, fără livrare. */
  total: number;
};

export type DetaliiCos = {
  stare: "incarcare" | "eroare" | "gata";
  /** Ultimul răspuns al serverului; rămâne pe ecran cât se cere altul. */
  date: CosSocotit | null;
  /** Pentru ce linii și ce localitate este `date`. */
  pentru: string;
  /** Ce a schimbat serverul față de ce s-a cerut; rămâne până la următoarea acțiune. */
  avis: { limitate: string[]; scoase: boolean };
};

const CHEIE = "cos-v1";
const GOL: Cos = { linii: [], total: 0 };
const FARA_AVIS = { limitate: [] as string[], scoase: false };
const DETALII_GOALE: DetaliiCos = { stare: "incarcare", date: null, pentru: "", avis: FARA_AVIS };

let curent: Cos | null = null;
let detalii = DETALII_GOALE;
let improspatat = false;
const ascultatori = new Set<() => void>();
/** Schimbările merg pe rând: două apăsări repezi nu se suprascriu. */
let coada: Promise<unknown> = Promise.resolve();

function citesteStocarea(): Cos {
  try {
    const salvat = JSON.parse(localStorage.getItem(CHEIE) ?? "null") as Partial<Cos> | null;
    const linii = curataLinii(salvat?.linii);
    if (!linii.length) return GOL;
    // un total stricat devine zero până îl recalculează serverul
    const total = Number.isSafeInteger(salvat!.total) && salvat!.total! >= 0 ? salvat!.total! : 0;
    return { linii, total };
  } catch {
    return GOL;
  }
}

const citeste = () => (curent ??= citesteStocarea());
const anunta = () => ascultatori.forEach((f) => f());

function pune(cos: Cos) {
  curent = cos;
  try {
    localStorage.setItem(CHEIE, JSON.stringify(cos));
  } catch {
    // stocare plină sau refuzată: coșul rămâne cât ține pagina
  }
  anunta();
}

function puneDetalii(schimbare: Partial<DetaliiCos>) {
  detalii = { ...detalii, ...schimbare };
  anunta();
}

function inCoada<T>(lucru: () => Promise<T>): Promise<T> {
  const rezultat = coada.then(lucru);
  coada = rezultat.catch(() => {});
  return rezultat;
}

export const cheieDetalii = (linii: LinieCerere[], localitate = "") => JSON.stringify([linii, localitate]);

async function socoteste(linii: LinieCerere[], localitate = "") {
  puneDetalii({ stare: "incarcare" });
  try {
    const raspuns = await calculeazaCosPublic(linii, localitate || undefined, document.documentElement.lang);
    const ramase = raspuns.linii.map(({ slug, cantitate }) => ({ slug, cantitate }));
    pune({ linii: ramase, total: raspuns.total });
    const schimbat = raspuns.scoase || raspuns.limitate.length > 0;
    puneDetalii({
      stare: "gata",
      date: raspuns,
      pentru: cheieDetalii(ramase, localitate),
      ...(schimbat ? { avis: { limitate: raspuns.limitate, scoase: raspuns.scoase } } : {}),
    });
    return raspuns;
  } catch (eroare) {
    puneDetalii({ stare: "eroare" });
    throw eroare;
  }
}

/** Câte bucăți dintr-un produs sunt în coș. */
const inCos = (linii: LinieCerere[], slug: string) => linii.find((l) => l.slug === slug)?.cantitate ?? 0;

/** `add_to_cart` pentru ce a intrat în plus față de coșul de dinainte. */
function raporteazaAdaugarea(vechi: LinieCerere[], raspuns: CosSocotit) {
  const intrate = raspuns.linii.flatMap((l) => {
    const cantitate = l.cantitate - inCos(vechi, l.slug);
    return cantitate > 0 ? [{ slug: l.slug, nume: l.nume, cantitate, total: (l.total / l.cantitate) * cantitate }] : [];
  });
  if (intrate.length) trimite("add_to_cart", comert(intrate.reduce((s, l) => s + l.total, 0), intrate));
}

async function adauga(noi: LinieCerere[]) {
  const vechi = citeste().linii;
  const linii = noi.reduce((lista, l) => cuAdaugare(lista, l.slug, l.cantitate), vechi);
  detalii = { ...detalii, avis: FARA_AVIS };
  const raspuns = await socoteste(linii);
  raporteazaAdaugarea(vechi, raspuns);
  if (!noi.every((n) => inCos(raspuns.linii, n.slug))) throw new Error("Un produs nu mai este de vânzare.");
  return {
    total: raspuns.total,
    /** Stocul nu a ajuns pentru tot ce s-a cerut. */
    limitat: noi.some((n) => inCos(raspuns.linii, n.slug) < inCos(linii, n.slug)),
    inCos: inCos(raspuns.linii, noi[0].slug),
  };
}

/** Aruncă atunci când produsul nu se mai poate cumpăra sau serverul nu răspunde. */
export const adaugaInCos = (slug: string, cantitate: number) => inCoada(() => adauga([{ slug, cantitate }]));

/** Toate liniile unei oferte, într-un singur pas: fie intră toate, fie nu se spune că au intrat. */
export const adaugaLinii = (noi: LinieCerere[]) => inCoada(() => adauga(noi));

export function puneCantitate(slug: string, cantitate: number) {
  return inCoada(async () => {
    detalii = { ...detalii, avis: FARA_AVIS };
    const vechi = citeste().linii;
    const linii = vechi.map((l) => (l.slug === slug ? { slug, cantitate } : l));
    raporteazaAdaugarea(vechi, await socoteste(linii, localitateaDin(detalii.pentru)));
  });
}

export function stergeDinCos(slug: string) {
  return inCoada(async () => {
    const linii = citeste().linii.filter((l) => l.slug !== slug);
    detalii = { ...detalii, avis: FARA_AVIS };
    // ștergerea nu așteaptă serverul: rândul dispare și dacă legătura e căzută
    pune({ linii, total: linii.length ? citeste().total : 0 });
    if (linii.length) await socoteste(linii, localitateaDin(detalii.pentru));
  });
}

const localitateaDin = (pentru: string) => (pentru ? ((JSON.parse(pentru) as [unknown, string])[1] ?? "") : "");

/** Cere din nou sumele pentru coșul de acum (la deschidere, la altă localitate). */
export function actualizeazaCos(localitate = "") {
  return inCoada(async () => {
    const linii = citeste().linii;
    if (linii.length) await socoteste(linii, localitate);
  }).catch(() => {});
}

/** După o comandă trimisă. */
export function golesteCos() {
  detalii = DETALII_GOALE;
  pune(GOL);
}

function aboneaza(f: () => void) {
  ascultatori.add(f);
  // prețurile se pot fi schimbat de la ultima vizită
  if (!improspatat && citeste().linii.length) {
    improspatat = true;
    void actualizeazaCos();
  }
  const altaFila = (e: StorageEvent) => {
    if (e.key !== CHEIE) return;
    curent = citesteStocarea();
    f();
  };
  window.addEventListener("storage", altaFila);
  return () => {
    ascultatori.delete(f);
    window.removeEventListener("storage", altaFila);
  };
}

/** Pe server și la prima randare coșul e gol, apoi apare cel din browser. */
export const useCos = () => useSyncExternalStore(aboneaza, citeste, () => GOL);

export const useDetaliiCos = () =>
  useSyncExternalStore(
    aboneaza,
    () => detalii,
    () => DETALII_GOALE,
  );

const fara = () => () => {};
/** `false` pe server și la prima randare, când coșul din browser nu e încă citit. */
export const useInBrowser = () =>
  useSyncExternalStore(
    fara,
    () => true,
    () => false,
  );

export const bucati = (cos: Cos) => cos.linii.reduce((s, l) => s + l.cantitate, 0);
