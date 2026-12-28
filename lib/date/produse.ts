import "server-only";
import type { Produs } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { formatData } from "@/lib/timp";
import { listaCategorii } from "./categorii";
import { prisma } from "./client";
import { calculeazaDisponibilitate } from "./stoc";

/** Numai ce arată pagina; numărul din stoc nu pleacă de pe server. */
function public_(p: Produs & { inStoc: boolean }) {
  return {
    slug: p.slug,
    nume: p.nume,
    volumMl: p.volumMl,
    unitati: p.unitati,
    carbogazoasa: p.carbogazoasa,
    pret: p.pret,
    inStoc: p.inStoc,
    imagine: p.imagini[0] ?? null,
    popular: p.popular,
    esteTest: p.esteTest,
  };
}

export type ProdusLista = ReturnType<typeof public_>;

/*
 * Slugurile vin din adresă, deci le alege vizitatorul. La funcțiile `use cache`
 * de mai jos ajung numai cele care există: altfel fiecare adresă inventată ar
 * lăsa în memorie o intrare pe care limita cache-ului nu o elimină.
 */
export async function listaProduse(categorie?: string): Promise<ProdusLista[]> {
  if (categorie !== undefined && !(await listaCategorii()).some((c) => c.slug === categorie)) return [];
  return citesteListaProduse(categorie);
}

export async function getProdus(slug: string) {
  // lista tuturor produselor publicate este și lista adreselor valide
  if (!(await listaProduse()).some((p) => p.slug === slug)) return null;
  return citesteProdus(slug);
}

/**
 * Apa a cărei compoziție se poate arăta: primul produs real sau de test care are
 * buletin de analiză. Fără buletin, nimic.
 */
export async function calitateaApei() {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "produse");
  const produse = await prisma.produs.findMany({
    where: { publicat: true },
    orderBy: [{ ordine: "asc" }, { nume: "asc" }],
    select: { slug: true, nume: true, compozitie: true, sursaApei: true, producator: true, esteTest: true },
  });
  // un buletin fără număr sau dată nu dovedește nimic
  const cu = produse.find((p) => p.compozitie?.buletinNr && p.compozitie.buletinData);
  if (!cu?.compozitie) return null;
  const { buletinData, buletinFisier, ...valori } = cu.compozitie;
  return {
    slug: cu.slug,
    nume: cu.nume,
    sursaApei: cu.sursaApei,
    producator: cu.producator,
    esteTest: cu.esteTest,
    buletinFisier,
    compozitie: {
      ...(Object.fromEntries(Object.entries(valori).filter(([, v]) => v !== null)) as Record<string, number> & { buletinNr: string }),
      buletinData: formatData(buletinData!),
    },
  };
}

async function citesteListaProduse(categorie?: string): Promise<ProdusLista[]> {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "produse");
  const produse = await prisma.produs.findMany({
    where: { publicat: true, ...(categorie ? { categorie: { is: { slug: categorie } } } : {}) },
    orderBy: [{ ordine: "asc" }, { nume: "asc" }],
  });
  return (await calculeazaDisponibilitate(produse)).map(public_);
}

async function citesteProdus(slug: string) {
  "use cache";
  cacheLife("catalog");
  // eticheta se pune și pentru null, ca un produs nou să apară imediat
  cacheTag("tot", "produse", `produs:${slug}`);
  const produs = await prisma.produs.findFirst({ where: { slug, publicat: true }, include: { categorie: true } });
  if (!produs) return null;
  const [cuStoc] = await calculeazaDisponibilitate([produs]);
  // aceeași apă în alte mărimi (câmpul „Familie” din panou)
  const familie = produs.familie
    ? await prisma.produs.findMany({
        where: { familie: produs.familie, publicat: true, id: { not: produs.id } },
        orderBy: [{ volumMl: "asc" }, { unitati: "asc" }],
      })
    : [];
  const { categorie } = produs;
  return {
    ...public_(cuStoc),
    sku: produs.sku,
    categorie: categorie.publicat ? { slug: categorie.slug, nume: categorie.nume } : null,
    familie: produs.familie,
    variante: familie
      .filter((v) => v.volumMl !== produs.volumMl || v.unitati !== produs.unitati)
      .map(({ slug, sku, volumMl, unitati, pret, esteTest }) => ({ slug, sku, volumMl, unitati, pret, esteTest })),
    rezumat: produs.rezumat,
    descriere: produs.descriere,
    imagini: produs.imagini,
    seo: produs.seo,
    ru: Boolean(produs.ru?.publicat),
  };
}
