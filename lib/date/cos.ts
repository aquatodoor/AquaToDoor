import "server-only";
/**
 * Coșul socotit pe server: browserul trimite numai ce și cât, iar prețurile,
 * ofertele și disponibilitatea se citesc de aici, cu aceeași funcție ca la
 * comandă. Fără cache: stocul și prețul sunt cele de acum.
 */
import { calculeazaCos, type OfertaCalcul } from "@/lib/preturi/calcul";
import { prisma } from "./client";
import { calculeazaDisponibilitate } from "./stoc";
import { filtruOferteActive } from "./tranzactii";

export async function socotesteCos(cerute: { slug: string; cantitate: number }[]) {
  const produse = await prisma.produs.findMany({ where: { slug: { in: cerute.map((l) => l.slug) }, publicat: true } });
  const deVanzare = (await calculeazaDisponibilitate(produse)).filter((p) => p.inStoc);
  const dupaSlug = new Map(deVanzare.map((p) => [p.slug, p]));
  const linii = cerute.filter((l) => dupaSlug.has(l.slug));
  const oferte = linii.length ? await prisma.oferta.findMany({ where: filtruOferteActive(new Date()) }) : [];
  const calcul = calculeazaCos({
    linii: linii.map((l) => ({ produsId: dupaSlug.get(l.slug)!.id, cantitate: l.cantitate })),
    produse: new Map(deVanzare.map((p) => [p.id, p])),
    oferte: oferte as OfertaCalcul[],
  });
  return {
    linii: calcul.linii.map((l) => ({ slug: l.produs.slug, nume: l.produs.nume, cantitate: l.cantitate })),
    /** Produsele cu reducerile scăzute, fără livrare, în bani. */
    total: calcul.subtotal - calcul.reducere,
  };
}
