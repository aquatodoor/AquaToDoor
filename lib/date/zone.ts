import "server-only";
/** Pragul de livrare gratuită, din aceleași zone ca la comandă. */
import { cacheLife, cacheTag } from "next/cache";
import { alegePrag } from "@/lib/preturi/prag";
import { prisma } from "./client";
import { ru } from "@/dictionare/ru";
import { zonaInLimba, type Limba } from "./traducere";

/** Zonele active, pentru tabelul de livrare. */
export async function listaZone(limba: Limba = "ro") {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "zone");
  const zone = await prisma.zonaLivrare.findMany({ where: { activa: true }, orderBy: [{ ordine: "asc" }, { nume: "asc" }] });
  return zone.map((z) => zonaInLimba(z, limba, ru.livrare.zone.termenTelefon)).map(({ nume, localitati, cost, pragGratuit, comandaMinima, termen, intervale, implicita, esteTest }) => ({
    nume,
    localitati,
    cost,
    pragGratuit,
    comandaMinima,
    termen,
    intervale,
    implicita,
    esteTest,
  }));
}

export async function pragLivrare(limba: Limba = "ro") {
  "use cache";
  cacheLife("catalog");
  cacheTag("tot", "zone");
  const zone = await prisma.zonaLivrare.findMany({ where: { activa: true } });
  return alegePrag(zone.map((z) => zonaInLimba(z, limba, ru.livrare.zone.termenTelefon)));
}
