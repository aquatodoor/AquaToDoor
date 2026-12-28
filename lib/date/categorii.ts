import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";

export async function listaCategorii() {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "categorii");
  const categorii = await prisma.categorie.findMany({ where: { publicat: true }, orderBy: [{ ordine: "asc" }, { nume: "asc" }] });
  return categorii.map(({ slug, nume, imagine }) => ({ slug, nume, imagine }));
}

/** În cache intră numai slugurile publicate, nu orice scrie un vizitator în adresă. */
export async function getCategorie(slug: string) {
  if (!(await listaCategorii()).some((c) => c.slug === slug)) return null;
  return citesteCategorie(slug);
}

async function citesteCategorie(slug: string) {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "categorii", `categorie:${slug}`);
  const c = await prisma.categorie.findFirst({ where: { slug, publicat: true } });
  return c
    ? {
        slug: c.slug,
        nume: c.nume,
        h1: c.h1,
        introducere: c.introducere,
        textJos: c.textJos,
        intrebari: c.intrebari.map(({ intrebare, raspuns }) => ({ intrebare, raspuns })),
        imagine: c.imagine,
        seo: c.seo,
        ru: Boolean(c.ru?.publicat),
        esteTest: c.esteTest,
      }
    : null;
}
