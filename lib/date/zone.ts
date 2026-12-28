import "server-only";
/** Pragul de livrare gratuită, din aceleași zone ca la comandă. */
import { cacheLife, cacheTag } from "next/cache";
import { alegePrag } from "@/lib/preturi/prag";
import { prisma } from "./client";

/** Zonele active, pentru tabelul de livrare. */
export async function listaZone() {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "zone");
  const zone = await prisma.zonaLivrare.findMany({ where: { activa: true }, orderBy: [{ ordine: "asc" }, { nume: "asc" }] });
  return zone.map(({ nume, localitati, cost, pragGratuit, termen, intervale, implicita, esteTest }) => ({
    nume,
    localitati,
    cost,
    pragGratuit,
    termen,
    intervale,
    implicita,
    esteTest,
  }));
}

export async function pragLivrare() {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "zone");
  return alegePrag(
    await prisma.zonaLivrare.findMany({
      where: { activa: true },
      select: { nume: true, pragGratuit: true, implicita: true, esteTest: true },
    }),
  );
}
