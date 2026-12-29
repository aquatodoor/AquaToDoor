import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";
import { articolInLimba, categorieBlogInLimba, type Limba } from "./traducere";

/* În cache intră numai slugurile care există, nu orice scrie un vizitator în adresă. */
export async function listaArticole(categorie?: string, limba: Limba = "ro") {
  if (categorie !== undefined && !(await listaCategoriiBlog(limba)).some((c) => c.slug === categorie)) return [];
  return citesteListaArticole(categorie, limba);
}

export async function getArticol(slug: string, limba: Limba = "ro") {
  if (!(await listaArticole(undefined, limba)).some((a) => a.slug === slug)) return null;
  return citesteArticol(slug, limba);
}

export async function getCategorieBlog(slug: string, limba: Limba = "ro") {
  if (!(await listaCategoriiBlog(limba)).some((c) => c.slug === slug)) return null;
  return citesteCategorieBlog(slug, limba);
}

async function citesteListaArticole(categorie: string | undefined, limba: Limba) {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "articole");
  const articole = await prisma.articol.findMany({
    where: { stare: "PUBLICAT", ...(categorie ? { categorie: { is: { slug: categorie } } } : {}) },
    orderBy: { publicatLa: "desc" },
    include: { categorie: true },
  });
  // un articol apare în rusă numai dacă și categoria lui este tradusă
  const traduse = articole.flatMap((a) => {
    const articol = articolInLimba(a, limba);
    const categorie = categorieBlogInLimba(a.categorie, limba);
    return articol && categorie ? [{ ...articol, categorie }] : [];
  });
  return traduse.map(({ slug, titlu, rezumat, imagine, publicatLa, esteTest, categorie }) => ({
    categorie: { slug: categorie.slug, nume: categorie.nume },
    slug,
    titlu,
    rezumat,
    imagine,
    publicatLa: publicatLa?.toISOString() ?? null,
    esteTest,
  }));
}

async function citesteArticol(slug: string, limba: Limba) {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "articole", "produse", `articol:${slug}`);
  const gasit = await prisma.articol.findFirst({ where: { slug, stare: "PUBLICAT" }, include: { autor: true, categorie: true } });
  const a = gasit && articolInLimba(gasit, limba);
  const categorie = gasit && categorieBlogInLimba(gasit.categorie, limba);
  if (!a || !categorie) return null;
  const alese = a.produseIds.length
    ? await prisma.produs.findMany({ where: { id: { in: a.produseIds }, publicat: true }, select: { id: true, slug: true } })
    : [];
  return {
        continut: a.continut,
        surse: a.surse,
        /** Slugurile produselor alese în panou, în ordinea de acolo. */
        produse: a.produseIds.flatMap((id) => alese.find((p) => p.id === id)?.slug ?? []),
        // funcția și biografia sunt scrise numai în română
        autor: { nume: a.autor.nume, functie: limba === "ro" ? a.autor.functie : null, biografie: limba === "ro" ? a.autor.biografie : null, imagine: a.autor.imagine, esteTest: a.autor.esteTest },
        categorie: { slug: categorie.slug, nume: categorie.nume, esteTest: categorie.esteTest },
        slug: a.slug,
        titlu: a.titlu,
        rezumat: a.rezumat,
        imagine: a.imagine,
        publicatLa: a.publicatLa?.toISOString() ?? null,
        actualizatLa: a.actualizatLa.toISOString(),
        seo: a.seo,
        ru: Boolean(articolInLimba(gasit, "ru") && categorieBlogInLimba(gasit.categorie, "ru")),
        esteTest: a.esteTest,
  };
}

export async function listaCategoriiBlog(limba: Limba = "ro") {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "articole");
  const categorii = await prisma.categorieBlog.findMany({ orderBy: { nume: "asc" } });
  return categorii.flatMap((c) => categorieBlogInLimba(c, limba) ?? []).map(({ slug, nume }) => ({ slug, nume }));
}

async function citesteCategorieBlog(slug: string, limba: Limba) {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "articole", `categorie-blog:${slug}`);
  const gasita = await prisma.categorieBlog.findFirst({ where: { slug } });
  const c = gasita && categorieBlogInLimba(gasita, limba);
  if (!c) return null;
  // perechea rusă se anunță numai când are și articole: fără ele nu se indexează
  const ru = Boolean(categorieBlogInLimba(gasita, "ru")) && (await citesteListaArticole(undefined, "ru")).some((a) => a.categorie.slug === slug);
  return { slug: c.slug, nume: c.nume, introducere: c.introducere, seo: c.seo, ru, esteTest: c.esteTest };
}
