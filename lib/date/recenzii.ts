import "server-only";
/** Recenziile reale: numai cele aprobate. Cele de test nu se afișează niciodată. */
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";

export async function listaRecenzii() {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "recenzii", "produse");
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
