/**
 * Ce se desenează pe imaginea de distribuire a fiecărui fel de pagină. Aceleași
 * funcții le folosesc metadata (pentru amprenta din adresă) și ruta /og (pentru
 * desen), deci adresa se schimbă exact când se schimbă imaginea.
 */
import type { Dictionar } from "@/dictionare/ro";
import type { getArticol, getCategorieBlog } from "@/lib/date/articole";
import type { getCategorie } from "@/lib/date/categorii";
import type { getOferta } from "@/lib/date/oferte";
import type { getProdus, ProdusLista } from "@/lib/date/produse";
import { lipsaCantitate } from "@/lib/seo/compune";

export type Produs = NonNullable<Awaited<ReturnType<typeof getProdus>>>;
export type Categorie = NonNullable<Awaited<ReturnType<typeof getCategorie>>>;
export type Oferta = NonNullable<Awaited<ReturnType<typeof getOferta>>>;
export type Articol = NonNullable<Awaited<ReturnType<typeof getArticol>>>;
export type CategorieBlog = NonNullable<Awaited<ReturnType<typeof getCategorieBlog>>>;

export type ContinutOg = {
  titlu: string;
  /** Rândul de sub titlu: volumul, cuprinsul ofertei. */
  detaliu: string;
  /** Cheia fotografiei din stocare, pusă în dreapta. */
  foto: string | null;
  /** Imaginea încărcată din panou anume pentru distribuire: înlocuiește desenul. */
  proprie: string | null;
};

const continut = (titlu: string, detaliu = "", foto?: string | null, proprie?: string | null): ContinutOg => ({
  titlu,
  detaliu,
  foto: foto || null,
  proprie: proprie || null,
});

export const ogPagina = (titlu: string) => continut(titlu);

export const ogProdus = (p: Produs, dict: Dictionar) =>
  continut(p.nume, lipsaCantitate(p.nume, p.volumMl, p.unitati, dict), p.imagine?.cheie, p.seo?.imagineOg);

/** Categoria fără fotografie proprie o folosește pe a primului ei produs. */
export const ogCategorie = (c: Categorie, produse: ProdusLista[]) =>
  continut(c.h1 || c.nume, "", c.imagine?.cheie ?? produse.find((p) => p.imagine)?.imagine?.cheie, c.seo?.imagineOg);

export const ogOferta = (o: Oferta) => continut(o.nume, o.include.join(", "), o.imagine?.cheie, o.seo?.imagineOg);

export const ogArticol = (a: Articol) => continut(a.titlu, "", a.imagine?.cheie, a.seo?.imagineOg);

export const ogTema = (c: CategorieBlog) => continut(c.nume, "", null, c.seo?.imagineOg);
