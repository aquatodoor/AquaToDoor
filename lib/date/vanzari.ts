import "server-only";
/** Câte bucăți din fiecare produs s-au comandat de curând, pentru comanda rapidă. */
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";

const ZILE = 90;

export async function vanzariPeProdus() {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "produse");
  const comenzi = await prisma.comanda.findMany({
    where: {
      esteTest: false,
      stare: { notIn: ["ANULATA", "RETURNATA"] },
      creatLa: { gte: new Date(Date.now() - ZILE * 24 * 60 * 60 * 1000) },
    },
    select: { linii: true },
    orderBy: { creatLa: "desc" },
    take: 1000,
  });
  const bucati: Record<string, number> = {};
  for (const { linii } of comenzi) {
    for (const { slug, cantitate } of linii) bucati[slug] = (bucati[slug] ?? 0) + cantitate;
  }
  return bucati;
}
