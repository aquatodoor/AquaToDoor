import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";
import { categorieInLimba, type Limba } from "./traducere";

export async function listaCategorii(limba: Limba = "ro") {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "categorii");
  const categorii = await prisma.categorie.findMany({ where: { publicat: true }, orderBy: [{ ordine: "asc" }, { nume: "asc" }] });
  return categorii.flatMap((c) => categorieInLimba(c, limba) ?? []).map(({ slug, nume, imagine }) => ({ slug, nume, imagine }));
}

/** În cache intră numai slugurile publicate, nu orice scrie un vizitator în adresă. */
export async function getCategorie(slug: string, limba: Limba = "ro") {
  if (!(await listaCategorii(limba)).some((c) => c.slug === slug)) return null;
  return citesteCategorie(slug, limba);
}

async function citesteCategorie(slug: string, limba: Limba) {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "categorii", `categorie:${slug}`);
  const gasita = await prisma.categorie.findFirst({ where: { slug, publicat: true } });
  const c = gasita && categorieInLimba(gasita, limba);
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
        ru: Boolean(categorieInLimba(gasita, "ru")),
        esteTest: c.esteTest,
      }
    : null;
}
