import "server-only";
/** Cifrele de pe prima pagină a panoului și jurnalul. */
import { drept, are } from "@/lib/roluri";
import { cereRol } from "@/lib/auth/sesiune";
import { prisma } from "./client";
import { filtruOferteActive } from "./tranzactii";

export async function privire() {
  const { rol } = await cereRol(drept.catalogVede);
  const vinde = are(rol, drept.vanzare);
  const [comenziNoi, cereriNoi, mesaje, retururi, produse, oferteActive, test] = await Promise.all([
    vinde ? prisma.comanda.count({ where: { stare: "NOUA" } }) : 0,
    vinde ? prisma.cerereOferta.count({ where: { stare: "NOUA" } }) : 0,
    vinde ? prisma.mesajContact.count({ where: { stare: "NOUA" } }) : 0,
    vinde ? prisma.cerereRetur.count({ where: { stare: "NOUA" } }) : 0,
    prisma.produs.findMany({ where: { publicat: true, tip: "SIMPLU" }, select: { id: true, nume: true, stoc: true, pragStocMic: true } }),
    prisma.oferta.count({ where: filtruOferteActive(new Date()) }),
    prisma.produs.count({ where: { esteTest: true } }),
  ]);
  return {
    comenziNoi,
    cereriNoi,
    mesajeNoi: mesaje + retururi,
    stocMic: produse.filter((p) => p.stoc <= p.pragStocMic).map(({ id, nume, stoc }) => ({ id, nume, stoc })),
    oferteActive,
    areDateTest: test > 0,
  };
}

export async function jurnal() {
  await cereRol(drept.administrare);
  const intrari = await prisma.jurnal.findMany({ orderBy: { la: "desc" }, take: 200 });
  const autori = await prisma.user.findMany({ where: { id: { in: [...new Set(intrari.map((i) => i.utilizatorId))] } } });
  const nume = new Map(autori.map((u) => [u.id, u.name]));
  return intrari.map((i) => ({
    id: i.id,
    la: i.la,
    cine: nume.get(i.utilizatorId) ?? "—",
    actiune: i.actiune,
    model: i.model,
    titlu: (i.detalii as { titlu?: string } | null)?.titlu ?? i.documentId,
  }));
}
