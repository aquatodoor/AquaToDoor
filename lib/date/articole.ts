import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";

/* În cache intră numai slugurile care există, nu orice scrie un vizitator în adresă. */
export async function listaArticole(categorie?: string) {
  if (categorie !== undefined && !(await listaCategoriiBlog()).some((c) => c.slug === categorie)) return [];
  return citesteListaArticole(categorie);
}

export async function getArticol(slug: string) {
  if (!(await listaArticole()).some((a) => a.slug === slug)) return null;
  return citesteArticol(slug);
}

export async function getCategorieBlog(slug: string) {
  if (!(await listaCategoriiBlog()).some((c) => c.slug === slug)) return null;
  return citesteCategorieBlog(slug);
}

async function citesteListaArticole(categorie?: string) {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "articole");
  const articole = await prisma.articol.findMany({
    where: { stare: "PUBLICAT", ...(categorie ? { categorie: { is: { slug: categorie } } } : {}) },
    orderBy: { publicatLa: "desc" },
  });
  return articole.map(({ slug, titlu, rezumat, imagine, publicatLa, esteTest }) => ({
    slug,
    titlu,
    rezumat,
    imagine,
    publicatLa: publicatLa?.toISOString() ?? null,
    esteTest,
  }));
}

async function citesteArticol(slug: string) {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "articole", `articol:${slug}`);
  const a = await prisma.articol.findFirst({ where: { slug, stare: "PUBLICAT" }, include: { autor: true, categorie: true } });
  return a
    ? {
        autor: { nume: a.autor.nume, esteTest: a.autor.esteTest },
        categorie: { slug: a.categorie.slug, nume: a.categorie.nume, esteTest: a.categorie.esteTest },
        slug: a.slug,
        titlu: a.titlu,
        rezumat: a.rezumat,
        imagine: a.imagine,
        publicatLa: a.publicatLa?.toISOString() ?? null,
        actualizatLa: a.actualizatLa.toISOString(),
        seo: a.seo,
        ru: Boolean(a.ru?.publicat),
        esteTest: a.esteTest,
      }
    : null;
}

export async function listaCategoriiBlog() {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "articole");
  const categorii = await prisma.categorieBlog.findMany({ orderBy: { nume: "asc" } });
  return categorii.map(({ slug, nume }) => ({ slug, nume }));
}

async function citesteCategorieBlog(slug: string) {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "articole", `categorie-blog:${slug}`);
  const c = await prisma.categorieBlog.findFirst({ where: { slug } });
  return c
    ? { slug: c.slug, nume: c.nume, introducere: c.introducere, seo: c.seo, ru: Boolean(c.ru?.publicat), esteTest: c.esteTest }
    : null;
}
