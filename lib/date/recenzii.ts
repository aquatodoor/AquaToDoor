import "server-only";
/** Recenziile reale: numai cele aprobate. Cele de test nu se afișează niciodată. */
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";
import type { Limba } from "./traducere";

export async function listaRecenzii(limba: Limba = "ro") {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "recenzii", "produse");
  // recenziile sunt textul cumpărătorilor, scris în română
  if (limba !== "ro") return [];
  const recenzii = await prisma.recenzie.findMany({
    where: { aprobata: true, esteTest: false },
    orderBy: { creatLa: "desc" },
    take: 4,
  });
  if (!recenzii.length) return [];
  const produse = await prisma.produs.findMany({
    where: { id: { in: recenzii.map((r) => r.produsId) }, publicat: true },
    select: { id: true, nume: true, slug: true },
  });
  return recenzii.map((r) => {
    const produs = produse.find((p) => p.id === r.produsId);
    return {
      id: r.id,
      autor: r.autor,
      nota: r.nota,
      text: r.text,
      produs: produs ? { nume: produs.nume, slug: produs.slug } : null,
    };
  });
}
