import "server-only";
/** Disponibilitatea arătată pe site: un pachet depinde de componentele lui (4.2); fără preț nu se poate comanda. */
import { prisma } from "./client";

type CuStoc = { tip: string; pret: number; stoc: number; componente: { produsId: string; cantitate: number }[] };

export async function calculeazaDisponibilitate<P extends CuStoc>(produse: P[]): Promise<(P & { inStoc: boolean })[]> {
  const ids = [...new Set(produse.flatMap((p) => (p.tip === "PACHET" ? p.componente.map((c) => c.produsId) : [])))];
  const componente = ids.length ? await prisma.produs.findMany({ where: { id: { in: ids } }, select: { id: true, stoc: true } }) : [];
  const stoc = new Map(componente.map((c) => [c.id, c.stoc]));
  return produse.map((p) => ({
    ...p,
    inStoc:
      p.pret > 0 &&
      (p.tip === "PACHET" && p.componente.length
        ? p.componente.every((c) => (stoc.get(c.produsId) ?? 0) >= c.cantitate)
        : p.stoc > 0),
  }));
}
