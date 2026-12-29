/**
 * Operațiile care trebuie să se întâmple împreună sau deloc: comanda cu scăderea
 * stocului (docs/arhitectura.md, 4.3), anularea ei și mutarea unei adrese (3.4).
 *
 * Primesc clientul bazei de date ca argument și nu importă nimic de la server,
 * ca testele să le poată rula direct pe o bază de test.
 */
import { randomBytes } from "node:crypto";
import type { MetodaPlata, Prisma, PrismaClient, StareComanda } from "@prisma/client";
import { calculeazaCos, type OfertaCalcul } from "../preturi/calcul.ts";
import { emailValid, etichetaInterval, verificaLivrarea } from "../comenzi/reguli.ts";
import { MAXIM_BUCATI } from "../cos/reguli.ts";
import { dinLocal, pentruCampData } from "../timp.ts";

type Tx = Prisma.TransactionClient;

/** O greșeală pe care o poate corecta cel care a trimis datele. */
export class EroareComanda extends Error {
  readonly cod:
    | "stoc"
    | "produs"
    | "zona"
    | "comandaMinima"
    | "interval"
    | "intervalTrecut"
    | "dataTrecuta"
    | "dataPreaDeparte"
    | "ziNelivrata"
    | "email"
    | "stare"
    | "gol"
    | "cantitate"
    | "intervalPlin"
    | "pret"
    | "dublura"
    | "neconfirmate";
  readonly detalii: string;

  constructor(cod: EroareComanda["cod"], detalii = "") {
    super(`${cod}: ${detalii}`);
    this.name = "EroareComanda";
    this.cod = cod;
    this.detalii = detalii;
  }
}

const pauza = (ms: number) => new Promise((gata) => setTimeout(gata, ms));

/**
 * Tranzacție reluată la conflict de scriere (P2034): în MongoDB, a doua
 * tranzacție care atinge același document este respinsă, nu pusă la coadă.
 */
export async function inTranzactie<T>(db: PrismaClient, lucru: (tx: Tx) => Promise<T>): Promise<T> {
  for (let incercare = 1; ; incercare++) {
    try {
      return await db.$transaction(lucru, { maxWait: 10_000, timeout: 20_000 });
    } catch (eroare) {
      const cod = (eroare as { code?: string }).code;
      if (cod !== "P2034" || incercare >= 12) throw eroare;
      await pauza(20 * incercare + Math.random() * 40);
    }
  }
}

/** Ofertele publicate care se aplică acum sau urmează: nici încheiate, nici retrase. */
export function filtruOferteNeincheiate(acum: Date): Prisma.OfertaWhereInput {
  return {
    publicat: true,
    // în MongoDB un câmp lipsă și unul null sunt diferite (4.5)
    AND: [
      { OR: [{ seTerminaLa: null }, { seTerminaLa: { isSet: false } }, { seTerminaLa: { gt: acum } }] },
      { OR: [{ retrasaLa: null }, { retrasaLa: { isSet: false } }] },
    ],
  };
}

/** Ofertele care se aplică acum unui preț. */
export const filtruOferteActive = (acum: Date): Prisma.OfertaWhereInput => ({
  ...filtruOferteNeincheiate(acum),
  incepeLa: { lte: acum },
});

export type DateComanda = {
  linii: { produsId: string; cantitate: number }[];
  nume: string;
  telefon: string;
  email?: string | null;
  firma?: { companieId?: string | null; denumire: string; idno: string; codTva?: string | null; adresaJuridica?: string | null } | null;
  adresa: {
    localitate: string;
    strada: string;
    bloc?: string | null;
    scara?: string | null;
    etaj?: string | null;
    apartament?: string | null;
    interfon?: string | null;
    detalii?: string | null;
  };
  zonaId: string;
  livrareData: Date;
  livrareInterval: string;
  metodaPlata: MetodaPlata;
  observatii?: string | null;
  /** Aceeași cheie trimisă de două ori produce o singură comandă. */
  cheieIdempotenta: string;
  atribuire?: { sursa: string | null; mediu: string | null; campanie: string | null } | null;
  deCatre?: string | null;
  limba?: string;
  esteTest?: boolean;
  /** Numai pentru comenzile trimise de pe site, unde nu e de încredere nimic. */
  protectii?: {
    /** Totalul pe care l-a văzut clientul; altul înseamnă că s-a schimbat un preț. */
    totalAsteptat: number;
    /** Atâtea comenzi ale aceluiași număr pot aștepta confirmarea. */
    maximNeconfirmate: number;
    /** În atâtea minute, aceeași comandă trimisă iar (cu altă cheie) e o dublură. */
    dubluraMinute: number;
  };
};

/** Ce se scade din stoc pentru un produs: el însuși sau componentele pachetului. */
type ProdusStoc = { id: string; tip: string; componente: { produsId: string; cantitate: number }[] };

export function necesarStoc(linii: { produs: ProdusStoc; cantitate: number }[]): Map<string, number> {
  const necesar = new Map<string, number>();
  const adauga = (id: string, n: number) => necesar.set(id, (necesar.get(id) ?? 0) + n);
  for (const { produs, cantitate } of linii) {
    if (produs.tip !== "PACHET") adauga(produs.id, cantitate);
    // un pachet fără componente nu are de unde scădea: nu se poate vinde
    else if (!produs.componente.length) adauga(produs.id, cantitate);
    else for (const c of produs.componente) adauga(c.produsId, c.cantitate * cantitate);
  }
  return necesar;
}

/** Citește tot ce intră în preț și calculează, din baza de date, nu din cache. */
async function calculeazaDinBaza(
  db: Tx,
  date: Pick<DateComanda, "linii" | "zonaId" | "firma">,
  acum: Date,
) {
  if (!date.linii.length) throw new EroareComanda("gol");
  // după adunarea liniilor: altfel multe rânduri cu același produs ar trece de limită
  const bucati = new Map<string, number>();
  for (const { produsId, cantitate } of date.linii) bucati.set(produsId, (bucati.get(produsId) ?? 0) + cantitate);
  if ([...bucati.values()].some((n) => n > MAXIM_BUCATI)) throw new EroareComanda("cantitate", String(MAXIM_BUCATI));
  const ids = [...new Set(date.linii.map((l) => l.produsId))];
  const [produse, zona, oferte, companie] = await Promise.all([
    // cele cu „preț la cerere” (0) nu se comandă din coș
    db.produs.findMany({ where: { id: { in: ids }, publicat: true, pret: { gt: 0 } } }),
    db.zonaLivrare.findUnique({ where: { id: date.zonaId } }),
    db.oferta.findMany({ where: { ...filtruOferteActive(acum), produseIds: { hasSome: ids } } }),
    date.firma?.companieId ? db.companie.findUnique({ where: { id: date.firma.companieId } }) : null,
  ]);
  if (produse.length !== ids.length) throw new EroareComanda("produs");
  if (!zona?.activa) throw new EroareComanda("zona");

  const calcul = calculeazaCos({
    linii: date.linii,
    produse: new Map(produse.map((p) => [p.id, p])),
    oferte: oferte as OfertaCalcul[],
    firma: companie,
    zona,
  });
  if (calcul.subtotal - calcul.reducere < zona.comandaMinima) {
    throw new EroareComanda("comandaMinima", String(zona.comandaMinima));
  }
  return { calcul, zona };
}

/**
 * Cât din liniile cerute se poate vinde din stocul de acum. Pachetele și
 * produsele lor împart același stoc, deci liniile se servesc pe rând.
 */
export function limiteazaLaStoc<L extends { produs: ProdusStoc; cantitate: number }>(linii: L[], stoc: Map<string, number>) {
  const ramas = new Map(stoc);
  return linii.map((linie) => {
    const nevoie = [...necesarStoc([{ produs: linie.produs, cantitate: 1 }])];
    const cantitate = Math.max(0, Math.min(linie.cantitate, ...nevoie.map(([id, n]) => Math.floor((ramas.get(id) ?? 0) / n))));
    for (const [id, n] of nevoie) ramas.set(id, (ramas.get(id) ?? 0) - n * cantitate);
    return { ...linie, cantitate };
  });
}

/** Două comenzi cu aceeași amprentă sunt aceeași comandă. */
const amprenta = (linii: { produsId: string; cantitate: number }[], data: Date, interval: string, strada: string) =>
  [
    ...linii.map((l) => `${l.produsId}x${l.cantitate}`).sort(),
    pentruCampData(data),
    interval,
    strada.toLocaleLowerCase("ro").replace(/\s+/g, " ").trim(),
  ].join("|");

/** Verificările care se fac numai pentru comenzile de pe site, în tranzacția comenzii. */
async function protejeaza(tx: Tx, date: DateComanda, total: number, acum: Date) {
  const reguli = date.protectii;
  if (!reguli) return;

  const recente = await tx.comanda.findMany({
    where: { telefon: date.telefon, stare: { not: "ANULATA" }, creatLa: { gt: new Date(acum.getTime() - reguli.dubluraMinute * 60_000) } },
  });
  // liniile trimise pot repeta un produs, comanda păstrată nu
  const cantitati = new Map<string, number>();
  for (const l of date.linii) cantitati.set(l.produsId, (cantitati.get(l.produsId) ?? 0) + l.cantitate);
  const noua = amprenta(
    [...cantitati].map(([produsId, cantitate]) => ({ produsId, cantitate })),
    date.livrareData,
    date.livrareInterval,
    date.adresa.strada,
  );
  if (recente.some((c) => amprenta(c.linii, c.livrareData, c.livrareInterval, c.adresa.strada) === noua)) {
    throw new EroareComanda("dublura");
  }

  const neconfirmate = await tx.comanda.count({ where: { telefon: date.telefon, stare: "NOUA" } });
  if (neconfirmate >= reguli.maximNeconfirmate) throw new EroareComanda("neconfirmate");
  if (total !== reguli.totalAsteptat) throw new EroareComanda("pret", String(total));
}

/** Totalurile unei comenzi care încă nu există, pentru previzualizare. */
export function previzualizeazaComanda(
  db: PrismaClient,
  date: Pick<DateComanda, "linii" | "zonaId" | "firma">,
  acum = new Date(),
) {
  return calculeazaDinBaza(db, date, acum);
}

/**
 * Creează comanda și scade stocul în aceeași tranzacție. Prețurile se citesc și
 * se calculează aici; nimic din ce ține de bani nu vine de la client.
 */
export async function creeazaComanda(
  db: PrismaClient,
  date: DateComanda,
  acum = new Date(),
  /** Chemată numai când comanda chiar s-a creat acum: aici pleacă notificările. */
  laCreare?: () => void,
) {
  const dejaExista = () => db.comanda.findUnique({ where: { cheieIdempotenta: date.cheieIdempotenta } });
  const veche = await dejaExista();
  if (veche) return veche;
  if (date.email && !emailValid(date.email)) throw new EroareComanda("email");

  try {
    const noua = await inTranzactie(db, async (tx) => {
      const { calcul, zona } = await calculeazaDinBaza(tx, date, acum);
      const problema = verificaLivrarea(date.livrareData, date.livrareInterval, zona, acum);
      if (problema) throw new EroareComanda(problema.cod, "detalii" in problema ? problema.detalii : "");
      await protejeaza(tx, date, calcul.total, acum);

      // locurile unui interval: contorul de mai jos face ca două comenzi simultane să se vadă
      const capacitate = zona.intervale.find((i) => etichetaInterval(i) === date.livrareInterval && i.capacitate)?.capacitate;
      if (capacitate) {
        // toată ziua de la Chișinău, oricare ar fi ora păstrată în comandă
        const deLa = dinLocal(pentruCampData(date.livrareData))!;
        const panaLa = dinLocal(pentruCampData(new Date(deLa.getTime() + 36 * 3_600_000)))!;
        const ocupate = await tx.comanda.count({
          where: { zonaId: zona.id, livrareData: { gte: deLa, lt: panaLa }, livrareInterval: date.livrareInterval, stare: { not: "ANULATA" } },
        });
        if (ocupate >= capacitate) throw new EroareComanda("intervalPlin");
      }

      // întâi stocul: dacă nu ajunge, tranzacția se anulează fără urme
      const necesar = necesarStoc(calcul.linii);
      for (const [id, cantitate] of necesar) {
        const { count } = await tx.produs.updateMany({
          where: { id, stoc: { gte: cantitate } },
          data: { stoc: { decrement: cantitate } },
        });
        if (count === 0) {
          const produs = await tx.produs.findUnique({ where: { id }, select: { nume: true, stoc: true } });
          throw new EroareComanda("stoc", produs ? `${produs.nume} (${produs.stoc})` : id);
        }
      }

      const contor = await tx.contor.upsert({
        where: { id: "comenzi" },
        create: { id: "comenzi", valoare: 1001 },
        update: { valoare: { increment: 1 } },
      });

      const client = await tx.client.upsert({
        where: { telefon: date.telefon },
        create: {
          telefon: date.telefon,
          nume: date.nume,
          companieId: date.firma?.companieId ?? null,
          adrese: [date.adresa],
          esteTest: date.esteTest ?? false,
        },
        update: {},
      });

      return tx.comanda.create({
        data: {
          numar: contor.valoare,
          cheiePublica: randomBytes(24).toString("base64url"),
          cheieIdempotenta: date.cheieIdempotenta,
          istoric: [{ stare: "NOUA", la: acum, deCatre: date.deCatre ?? null }],
          linii: calcul.linii.map((l) => ({
            produsId: l.produs.id,
            sku: l.produs.sku,
            nume: l.produs.nume,
            slug: l.produs.slug,
            imagine: l.produs.imagini[0]?.cheie ?? null,
            volumMl: l.produs.volumMl,
            unitati: l.produs.unitati,
            pretLista: l.pretLista,
            pretUnitar: l.pretUnitar,
            garantieUnitara: l.garantieUnitara,
            cantitate: l.cantitate,
            total: l.total,
            ofertaId: l.ofertaId,
            ofertaNume: l.ofertaNume,
            // ce s-a scăzut efectiv, ca anularea să pună înapoi exact atât
            stocScazut: [...necesarStoc([l])].map(([produsId, cantitate]) => ({ produsId, cantitate })),
          })),
          subtotal: calcul.subtotal,
          reducere: calcul.reducere,
          costLivrare: calcul.costLivrare,
          garantii: calcul.garantii,
          total: calcul.total,
          clientId: client.id,
          nume: date.nume,
          telefon: date.telefon,
          email: date.email ?? null,
          firma: date.firma ?? null,
          adresa: date.adresa,
          zonaId: zona.id,
          zonaNume: zona.nume,
          livrareData: date.livrareData,
          atribuire: date.atribuire ?? null,
          livrareInterval: date.livrareInterval,
          metodaPlata: date.metodaPlata,
          observatii: date.observatii ?? null,
          limba: date.limba ?? "ro",
          esteTest: date.esteTest ?? false,
        },
      });
    });
    laCreare?.();
    return noua;
  } catch (eroare) {
    // dublu click: a doua tranzacție cade pe cheia unică, iar stocul ei se anulează
    const creata = await dejaExista();
    if (creata) return creata;
    throw eroare;
  }
}

/** Din ce stare în ce stare poate trece o comandă. */
export const tranzitii: Record<StareComanda, StareComanda[]> = {
  NOUA: ["CONFIRMATA", "ANULATA"],
  CONFIRMATA: ["IN_LIVRARE", "ANULATA"],
  IN_LIVRARE: ["LIVRATA", "ANULATA"],
  LIVRATA: ["RETURNATA"],
  ANULATA: [],
  RETURNATA: [],
};

/**
 * Schimbă starea. Anularea pune marfa înapoi în stoc, în aceeași tranzacție.
 * La retur stocul nu se schimbă: marfa întoarsă se verifică de om.
 */
export async function schimbaStareComanda(
  db: PrismaClient,
  id: string,
  stare: StareComanda,
  { deCatre, nota }: { deCatre?: string; nota?: string } = {},
) {
  return inTranzactie(db, async (tx) => {
    const comanda = await tx.comanda.findUnique({ where: { id } });
    if (!comanda || !tranzitii[comanda.stare].includes(stare)) throw new EroareComanda("stare");

    // condiția pe starea veche oprește două anulări simultane
    const { count } = await tx.comanda.updateMany({
      where: { id, stare: comanda.stare },
      data: { stare },
    });
    if (count === 0) throw new EroareComanda("stare");
    await tx.comanda.update({
      where: { id },
      data: { istoric: { push: { stare, la: new Date(), deCatre: deCatre ?? null, nota: nota || null } } },
    });

    const produseAtinse: string[] = [];
    if (stare === "ANULATA") {
      for (const linie of comanda.linii) {
        for (const { produsId, cantitate } of linie.stocScazut) {
          // produsul poate fi șters între timp
          await tx.produs.updateMany({ where: { id: produsId }, data: { stoc: { increment: cantitate } } });
          produseAtinse.push(produsId);
        }
      }
    }
    return { numar: comanda.numar, produseAtinse };
  });
}

/**
 * Trimite adresa veche spre cea nouă. Redirecturile mai vechi se îndreaptă
 * direct spre cea nouă, iar cel care pleacă din ea dispare: fără lanțuri și fără
 * bucle, și când un slug este readus la cel dinainte.
 */
export async function mutaAdresa(tx: Tx, deLa: string, catre: string) {
  if (deLa === catre) return;
  await tx.redirect.deleteMany({ where: { deLa: catre } });
  await tx.redirect.updateMany({ where: { catre: deLa }, data: { catre } });
  await tx.redirect.upsert({
    where: { deLa },
    create: { deLa, catre, automat: true },
    update: { catre, automat: true },
  });
}

/** O adresă care devine pagină reală nu mai redirecționează nicăieri. */
export async function elibereazaAdresa(tx: Tx, cale: string) {
  await tx.redirect.deleteMany({ where: { deLa: cale } });
}
