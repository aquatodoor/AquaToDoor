import "server-only";
/**
 * Comanda de pe site. Din browser vin numai ce, cât, unde, când și totalul
 * văzut; produsele, prețurile, zona și stocul se citesc de aici, iar comanda o
 * scrie aceeași funcție ca în panou (tranzactii.ts).
 */
import type { Comanda } from "@prisma/client";
import type { Atribuire } from "@/lib/analiza/adresa";
import type { ComandaCurata } from "@/lib/comenzi/formular";
import { zonaPentru } from "@/lib/comenzi/reguli";
import { MAXIM_COMANDA, type LinieCerere } from "@/lib/cos/reguli";
import { dinLocal } from "@/lib/timp";
import { prisma } from "./client";
import { zoneActive } from "./cos";
import { creeazaComanda, EroareComanda } from "./tranzactii";
import { produsInLimba, type Limba } from "./traducere";

/** Câte comenzi ale aceluiași număr pot aștepta telefonul de confirmare. */
const MAXIM_NECONFIRMATE = 3;
const DUBLURA_MINUTE = 10;

export type RefuzComanda = { cod: EroareComanda["cod"] | "general"; detalii: string };

export async function trimiteComandaSite(
  date: ComandaCurata,
  { cheie, linii, total, atribuire }: { cheie: string; linii: LinieCerere[]; total: number; atribuire?: Atribuire },
): Promise<{ comanda: Comanda; noua: boolean; refuz?: undefined } | { refuz: RefuzComanda }> {
  const refuz = (cod: RefuzComanda["cod"], detalii = "") => ({ refuz: { cod, detalii } });

  // o trimitere repetată primește comanda deja făcută, oricum arată magazinul acum
  const veche = await prisma.comanda.findUnique({ where: { cheieIdempotenta: cheie } });
  if (veche) return veche.telefon === date.telefon ? { comanda: veche, noua: false } : refuz("general");

  if (linii.reduce((s, l) => s + l.cantitate, 0) > MAXIM_COMANDA) return refuz("cantitate", String(MAXIM_COMANDA));
  const produse = await prisma.produs.findMany({ where: { slug: { in: linii.map((l) => l.slug) }, publicat: true } });
  const dupaSlug = new Map(produse.map((p) => [p.slug, p]));
  if (!linii.length || linii.some((l) => !dupaSlug.has(l.slug))) return refuz("produs");
  const zona = zonaPentru(await zoneActive(), date.localitate);
  if (!zona) return refuz("zona");
  const livrareData = dinLocal(date.data);
  if (!livrareData) return refuz("dataTrecuta");

  let noua = false;
  try {
    const comanda = await creeazaComanda(
      prisma,
      {
        linii: linii.map((l) => ({ produsId: dupaSlug.get(l.slug)!.id, cantitate: l.cantitate })),
        nume: date.nume,
        telefon: date.telefon,
        email: date.email || null,
        // fără `companieId`: prețurile negociate se dau numai din panou
        firma: date.firma
          ? { denumire: date.denumire, idno: date.idno, codTva: date.codTva || null, adresaJuridica: date.adresaJuridica || null }
          : null,
        adresa: { localitate: date.localitate, strada: date.strada, detalii: date.detalii || null },
        zonaId: zona.id,
        livrareData,
        livrareInterval: date.interval,
        metodaPlata: date.plata,
        cheieIdempotenta: cheie,
        atribuire: atribuire ?? null,
        esteTest: produse.some((p) => p.esteTest) || zona.esteTest,
        protectii: { totalAsteptat: total, maximNeconfirmate: MAXIM_NECONFIRMATE, dubluraMinute: DUBLURA_MINUTE },
      },
      new Date(),
      () => (noua = true),
    );
    return comanda.telefon === date.telefon ? { comanda, noua } : refuz("general");
  } catch (eroare) {
    if (!(eroare instanceof EroareComanda)) throw eroare;
    // stocul exact nu pleacă spre browser
    return refuz(eroare.cod, eroare.cod === "stoc" ? eroare.detalii.replace(/ \(\d+\)$/, "") : eroare.detalii);
  }
}

/** Paginile care arată stocul produselor dintr-o comandă. */
export async function eticheteComanda(comanda: Comanda) {
  const ids = comanda.linii.flatMap((l) => l.stocScazut.map((s) => s.produsId));
  const produse = await prisma.produs.findMany({ where: { id: { in: ids } }, select: { slug: true } });
  return ["produse", ...produse.map((p) => `produs:${p.slug}`)];
}

/**
 * Pagina de confirmare: numai cu cheia lungă și aleatorie a comenzii și numai
 * cu ce e nevoie pe ecran; adresa completă și numele nu pleacă de pe server.
 */
export async function comandaPublica(cheie: string, limba: Limba = "ro") {
  if (!/^[A-Za-z0-9_-]{32}$/.test(cheie)) return null;
  const c = await prisma.comanda.findUnique({ where: { cheiePublica: cheie } });
  if (!c) return null;
  // comanda păstrează numele românesc; în altă limbă se arată traducerea, dacă există
  const traduse =
    limba === "ro" ? [] : await prisma.produs.findMany({ where: { slug: { in: c.linii.map((l) => l.slug) } } });
  const numeTradus = new Map(traduse.flatMap((p) => produsInLimba(p, limba) ?? []).map((p) => [p.slug, p.nume]));
  return {
    numar: c.numar,
    stare: c.stare,
    linii: c.linii.map((l) => ({ slug: l.slug, nume: numeTradus.get(l.slug) ?? l.nume, cantitate: l.cantitate, total: l.total })),
    reducere: c.reducere,
    costLivrare: c.costLivrare,
    garantii: c.garantii,
    total: c.total,
    localitate: c.adresa.localitate,
    livrareData: c.livrareData,
    livrareInterval: c.livrareInterval,
    metodaPlata: c.metodaPlata,
    telefon: `${c.telefon.slice(0, 4)} ••• ••${c.telefon.slice(-3)}`,
    firma: Boolean(c.firma),
    cuEmail: Boolean(c.email),
    esteTest: c.esteTest,
  };
}
