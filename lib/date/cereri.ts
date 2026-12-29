import "server-only";
/** Ce trimit vizitatorii din formulare și se vede în panou, la „Mesaje”. */
import type { CerereCurata } from "@/lib/companii/formular";
import type { CerereReturCurata } from "@/lib/retur/formular";
import { prisma } from "./client";

const DUBLURA_MS = 10 * 60_000;

const inCurs = new Map<string, Promise<unknown>>();

/**
 * Două trimiteri deodată cu același conținut trec pe rând: altfel amândouă ar
 * căuta dublura înainte ca vreuna să fie scrisă (într-un singur proces).
 */
function peRand<T>(cheie: string, lucru: () => Promise<T>): Promise<T> {
  const rezultat = (inCurs.get(cheie) ?? Promise.resolve()).then(lucru);
  const coada: Promise<unknown> = rezultat
    .catch(() => {})
    .then(() => {
      if (inCurs.get(cheie) === coada) inCurs.delete(cheie);
    });
  inCurs.set(cheie, coada);
  return rezultat;
}

/**
 * Aceeași cerere trimisă de două ori în câteva minute se păstrează o singură
 * dată; una corectată (orice câmp schimbat) se păstrează și ea. Întoarce cererea
 * nouă sau `null` pentru o repetare.
 */
export function noteazaMesaj(date: { nume: string; contact: string; mesaj: string; esteTest: boolean }) {
  return peRand(JSON.stringify(["mesaj", date]), async () => {
    const deja = await prisma.mesajContact.findFirst({ where: { ...date, creatLa: { gt: new Date(Date.now() - DUBLURA_MS) } } });
    return deja ? null : prisma.mesajContact.create({ data: date });
  });
}

/**
 * Cererea de ofertă a unei firme. Repetare este cea care nu aduce nimic nou:
 * fiecare câmp completat e la fel într-o cerere abia primită. Starea de început
 * este „nouă”.
 */
export function noteazaCerereOferta(date: CerereCurata) {
  return peRand(JSON.stringify(["oferta", date]), async () => {
    const { companie, telefon } = date;
    const recente = await prisma.cerereOferta.findMany({
      where: { telefon, companie, creatLa: { gt: new Date(Date.now() - DUBLURA_MS) } },
    });
    const campuri = Object.keys(date) as (keyof CerereCurata)[];
    const deja = recente.some((veche) => campuri.every((camp) => date[camp] === null || veche[camp] === date[camp]));
    return deja ? null : prisma.cerereOferta.create({ data: date });
  });
}

/**
 * Cererea de retur. Se leagă de comandă numai când se potrivesc și numărul, și
 * telefonul. Produsele sunt scrise de client, deci stau în text, nu în `linii`.
 */
export function noteazaCerereRetur({ tip, produse, motiv, ...date }: CerereReturCurata) {
  const text = [tip === "revocare" ? "Revocare" : "Produs deteriorat", `Produse: ${produse}`, motiv && `Detalii: ${motiv}`]
    .filter(Boolean)
    .join("\n");
  return peRand(JSON.stringify(["retur", date, text]), async () => {
    const deja = await prisma.cerereRetur.findFirst({
      where: { ...date, motiv: text, creatLa: { gt: new Date(Date.now() - DUBLURA_MS) } },
    });
    if (deja) return null;
    const comanda = await prisma.comanda.findUnique({ where: { numar: date.comandaNumar }, select: { id: true, telefon: true } });
    const comandaId = comanda?.telefon === date.telefon ? comanda.id : null;
    return prisma.cerereRetur.create({ data: { ...date, motiv: text, comandaId } });
  });
}
