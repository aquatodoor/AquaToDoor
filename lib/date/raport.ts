import "server-only";
/** Raportul din panou: ce s-a comandat într-o perioadă. Comenzile anulate și returnate nu se numără. */
import { prisma } from "./client";

export async function raportVanzari({ zile, cuTeste }: { zile: number; cuTeste: boolean }) {
  const comenzi = await prisma.comanda.findMany({
    where: {
      stare: { notIn: ["ANULATA", "RETURNATA"] },
      ...(cuTeste ? {} : { esteTest: false }),
      ...(zile ? { creatLa: { gte: new Date(Date.now() - zile * 24 * 60 * 60 * 1000) } } : {}),
    },
    select: { total: true, linii: true, atribuire: true },
  });

  const produse = new Map<string, { nume: string; bucati: number; suma: number }>();
  const surse = new Map<string, { sursa: string | null; comenzi: number; suma: number }>();
  let suma = 0;
  for (const c of comenzi) {
    suma += c.total;
    for (const l of c.linii) {
      const p = produse.get(l.produsId) ?? { nume: l.nume, bucati: 0, suma: 0 };
      p.bucati += l.cantitate;
      p.suma += l.total;
      produse.set(l.produsId, p);
    }
    const a = c.atribuire;
    const sursa = a ? [a.sursa, a.mediu, a.campanie].map((v) => v ?? "–").join(" / ") : null;
    const s = surse.get(sursa ?? "") ?? { sursa, comenzi: 0, suma: 0 };
    s.comenzi += 1;
    s.suma += c.total;
    surse.set(sursa ?? "", s);
  }

  return {
    comenzi: comenzi.length,
    suma,
    medie: comenzi.length ? Math.round(suma / comenzi.length) : 0,
    produse: [...produse].map(([id, p]) => ({ id, ...p })).sort((a, b) => b.bucati - a.bucati || b.suma - a.suma),
    surse: [...surse.values()].sort((a, b) => b.comenzi - a.comenzi),
  };
}
