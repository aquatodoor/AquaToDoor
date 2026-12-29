/**
 * Datele din bază în limba cerută. În română rămân cum sunt; în rusă se
 * înlocuiesc cu `ru`, iar fără o traducere publicată și completă întorc `null`,
 * deci pagina sau rândul nu apare. Niciodată text românesc în locul celui rusesc.
 * Fișierul nu importă nimic la rulare, ca testele să îl poată citi direct.
 */
import type { Articol, Banner, Categorie, CategorieBlog, Oferta, PaginaStatica, Produs, ZonaLivrare } from "@prisma/client";

export type Limba = "ro" | "ru";

const plin = (text: string | null | undefined) => Boolean(text?.trim());

export function produsInLimba<T extends Produs>(p: T, limba: Limba): T | null {
  if (limba === "ro") return p;
  const r = p.ru;
  if (!r?.publicat || !plin(r.nume) || !plin(r.rezumat)) return null;
  return {
    ...p,
    nume: r.nume!,
    rezumat: r.rezumat!,
    descriere: plin(r.continut) ? r.continut! : r.rezumat!,
    intrebari: r.intrebari,
    seo: r.seo,
    imagini: p.imagini.map((i) => ({ ...i, alt: i.altRu || r.nume! })),
  };
}

export function categorieInLimba<T extends Categorie>(c: T, limba: Limba): T | null {
  if (limba === "ro") return c;
  const r = c.ru;
  if (!r?.publicat || !plin(r.nume) || !plin(r.rezumat)) return null;
  return {
    ...c,
    nume: r.nume!,
    h1: r.nume!,
    introducere: r.rezumat!,
    textJos: r.continut || null,
    intrebari: r.intrebari,
    seo: r.seo,
    imagine: c.imagine && { ...c.imagine, alt: c.imagine.altRu || r.nume! },
  };
}

export function ofertaInLimba<T extends Oferta>(o: T, limba: Limba): T | null {
  if (limba === "ro") return o;
  const r = o.ru;
  if (!r?.publicat || !plin(r.nume) || !plin(r.rezumat) || !plin(r.continut)) return null;
  // condițiile schimbă ce primește clientul: fără ele în rusă, oferta nu se publică
  if (plin(o.conditii) && !plin(r.conditii)) return null;
  return {
    ...o,
    nume: r.nume!,
    rezumat: r.rezumat!,
    continut: r.continut!,
    conditii: r.conditii ?? "",
    seo: r.seo,
    imagine: o.imagine && { ...o.imagine, alt: o.imagine.altRu || r.nume! },
  };
}

/** La banner: nume = titlu, rezumat = text, conținut = textul butonului. */
export function bannerInLimba<T extends Banner>(b: T, limba: Limba): T | null {
  if (limba === "ro") return b;
  const r = b.ru;
  if (!r?.publicat || !plin(r.nume) || !plin(r.continut) || (plin(b.text) && !plin(r.rezumat))) return null;
  const imagine = (i: T["imagineDesktop"]) => ({ ...i, alt: i.altRu || r.nume! });
  return {
    ...b,
    titlu: r.nume!,
    text: r.rezumat || null,
    buton: r.continut!,
    imagineDesktop: imagine(b.imagineDesktop),
    imagineMobil: imagine(b.imagineMobil),
  };
}

export function articolInLimba<T extends Articol>(a: T, limba: Limba): T | null {
  if (limba === "ro") return a;
  const r = a.ru;
  if (!r?.publicat || !plin(r.nume) || !plin(r.rezumat) || !plin(r.continut)) return null;
  return {
    ...a,
    titlu: r.nume!,
    rezumat: r.rezumat!,
    continut: r.continut!,
    seo: r.seo,
    imagine: a.imagine && { ...a.imagine, alt: a.imagine.altRu || r.nume! },
  };
}

export function categorieBlogInLimba<T extends CategorieBlog>(c: T, limba: Limba): T | null {
  if (limba === "ro") return c;
  const r = c.ru;
  if (!r?.publicat || !plin(r.nume) || !plin(r.rezumat)) return null;
  return { ...c, nume: r.nume!, introducere: r.rezumat!, seo: r.seo };
}

/** Întrebările și textele pentru Google ale unei pagini fixe. */
export function paginaInLimba(p: PaginaStatica, limba: Limba) {
  if (limba === "ro") return { intrebari: p.intrebari, seo: p.seo };
  return p.ru?.publicat ? { intrebari: p.ru.intrebari, seo: p.ru.seo } : null;
}

/**
 * Zona se arată și netradusă: numele este un loc, iar fără ea nu se poate
 * comanda. Termenul este text liber, deci fără traducere se pune `faraTermen`.
 */
export function zonaInLimba<T extends ZonaLivrare>(z: T, limba: Limba, faraTermen: string): T {
  if (limba === "ro") return z;
  return { ...z, nume: z.numeRu || z.nume, termen: z.termenRu || faraTermen };
}
