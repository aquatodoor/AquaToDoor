"use client";
/**
 * Coșul din browser: ce și cât (în `localStorage`) plus totalul primit de la
 * server. Browserul nu socotește prețuri. Task 15 îl extinde cu pagina de coș
 * (`laSchimbareCantitate`, ștergere) peste aceleași linii.
 */
import { useSyncExternalStore } from "react";
import { calculeazaCosPublic } from "./actiuni";
import { cuAdaugare, curataLinii, type LinieCerere } from "./reguli";

export type Cos = {
  linii: LinieCerere[];
  /** Bani, cu reducerile scăzute, fără livrare. */
  total: number;
};

const CHEIE = "cos-v1";
const GOL: Cos = { linii: [], total: 0 };

let curent: Cos | null = null;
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

function pune(cos: Cos) {
  curent = cos;
  try {
    localStorage.setItem(CHEIE, JSON.stringify(cos));
  } catch {
    // stocare plină sau refuzată: coșul rămâne cât ține pagina
  }
  ascultatori.forEach((anunta) => anunta());
}

function inCoada<T>(lucru: () => Promise<T>): Promise<T> {
  const rezultat = coada.then(lucru);
  coada = rezultat.catch(() => {});
  return rezultat;
}

async function socoteste(linii: LinieCerere[]) {
  const raspuns = await calculeazaCosPublic(linii);
  pune({ linii: raspuns.linii.map(({ slug, cantitate }) => ({ slug, cantitate })), total: raspuns.total });
  return raspuns;
}

/** Aruncă atunci când produsul nu se mai poate cumpăra sau serverul nu răspunde. */
export function adaugaInCos(slug: string, cantitate: number) {
  return inCoada(async () => {
    const raspuns = await socoteste(cuAdaugare(citeste().linii, slug, cantitate));
    if (!raspuns.linii.some((l) => l.slug === slug)) throw new Error("Produsul nu mai este de vânzare.");
    return { total: raspuns.total };
  });
}

function aboneaza(anunta: () => void) {
  ascultatori.add(anunta);
  // prețurile se pot fi schimbat de la ultima vizită
  if (!improspatat && citeste().linii.length) {
    improspatat = true;
    void inCoada(() => socoteste(citeste().linii)).catch(() => {});
  }
  const altaFila = (e: StorageEvent) => {
    if (e.key !== CHEIE) return;
    curent = citesteStocarea();
    anunta();
  };
  window.addEventListener("storage", altaFila);
  return () => {
    ascultatori.delete(anunta);
    window.removeEventListener("storage", altaFila);
  };
}

/** Pe server și la prima randare coșul e gol, apoi apare cel din browser. */
export const useCos = () => useSyncExternalStore(aboneaza, citeste, () => GOL);

export const bucati = (cos: Cos) => cos.linii.reduce((s, l) => s + l.cantitate, 0);
