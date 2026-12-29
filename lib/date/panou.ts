import "server-only";
/**
 * Citirea și scrierea din panou pentru secțiunile cu formular (lib/panou).
 * Fiecare operație verifică singură rolul, validează, scrie în jurnal și spune
 * ce etichete de cache trebuie golite.
 */
import type { Prisma } from "@prisma/client";
import { panou as t } from "@/dictionare/panou";
import { rute } from "@/config/rute";
import { DE_COMPLETAT } from "@/config/site";
import { caleInterna, cheieCale } from "@/lib/cai";
import { emailValid } from "@/lib/comenzi/reguli";
import { entitati, campurile, type IdSectiune } from "@/lib/panou/entitati";
import { valideaza, valoriDin, type Erori } from "@/lib/panou/valideaza";
import { valoriGoale, type Camp, type Optiune, type SursaOptiuni, type Valori } from "@/lib/panou/tipuri";
import { formatLei, formatMarime, pretPeLitru } from "@/lib/preturi/format";
import { formatData, formatDataOra, pentruCampDataOra } from "@/lib/timp";
import { are } from "@/lib/roluri";
import { cereRol, type Utilizator } from "@/lib/auth/sesiune";
import { amprentaText } from "@/lib/seo/text";
import { prisma } from "./client";
import { areSeo, paginaSeo, produseDupaId, textDublat } from "./seo";
import { elibereazaAdresa, filtruOferteNeincheiate, inTranzactie, mutaAdresa } from "./tranzactii";
import { normalizeazaTelefon } from "./telefon";

type Tx = Prisma.TransactionClient;
/** Un document oarecare: câmpurile sunt cele din descrierea secțiunii. */
type Doc = Record<string, unknown> & { id: string };

/** Partea din clientul Prisma folosită de formularele generice. */
type Model = {
  findMany(args?: object): Promise<Doc[]>;
  findUnique(args: object): Promise<Doc | null>;
  findFirst(args: object): Promise<Doc | null>;
  create(args: object): Promise<Doc>;
  update(args: object): Promise<Doc>;
  updateMany(args: object): Promise<{ count: number }>;
  delete(args: object): Promise<Doc>;
  count(args?: object): Promise<number>;
};

export class Refuz extends Error {
  readonly erori: Erori;
  constructor(mesaj: string, erori: Erori = {}) {
    super(mesaj);
    this.name = "Refuz";
    this.erori = erori;
  }
}

export type Rand = {
  id: string;
  titlu: string;
  detalii: string[];
  stare?: { text: string; ton: "succes" | "neutru" | "atentie" };
  test: boolean;
  imagine?: string | null;
};

type Context = { id: string | null; vechi: Doc | null; tx: Tx };

type Carlig = {
  model: string;
  ordine: object | object[];
  include?: object;
  rand: (doc: Doc, nume: Record<string, Map<string, string>>) => Rand;
  /** Adresa publică a documentului, dacă are una. */
  cale?: (doc: Doc) => string | null;
  /** Din forma din baza de date în forma formularului. */
  dinDoc?: (doc: Doc) => Record<string, unknown>;
  /** Din forma formularului în forma din baza de date. */
  spreDoc?: (date: Record<string, unknown>, vechi: Doc | null) => Record<string, unknown>;
  /** Cheile din baza de date schimbate odată cu un câmp de formular. */
  chei?: Record<string, string[]>;
  verifica?: (date: Record<string, unknown>, context: Context) => Promise<Erori>;
  dupaSalvare?: (nou: Doc, context: Context) => Promise<void>;
  /** Mesajul care oprește ștergerea, dacă documentul e folosit. */
  opresteStergerea?: (doc: Doc, tx: Tx) => Promise<string | null>;
  /** Unde trimite adresa publică după ștergere. */
  dupaStergere?: (doc: Doc) => string | null;
  etichete: (vechi: Doc | null, nou: Doc | null) => string[];
};

const s = (v: unknown) => (typeof v === "string" ? v : "");
const n = (v: unknown) => (typeof v === "number" ? v : 0);
const publicare = (doc: Doc) =>
  doc.publicat ? ({ text: t.comun.publicat, ton: "succes" } as const) : ({ text: t.comun.ciorna, ton: "neutru" } as const);
const perechi = (...doc: (Doc | null)[]) => doc.filter((d): d is Doc => d !== null).map((d) => s(d.slug));
const etichetaSlug = (prefix: string, vechi: Doc | null, nou: Doc | null) => perechi(vechi, nou).map((slug) => `${prefix}:${slug}`);

const model = (tx: Tx | typeof prisma, nume: string) => (tx as unknown as Record<string, Model>)[nume];

/** Două pagini nu pot avea același titlu sau aceeași descriere în rezultate. */
async function seoDublat(tx: Tx, model: string, vechi: Doc | null, nou: Record<string, unknown>): Promise<Erori> {
  if (!areSeo(model)) return {};
  return Object.fromEntries(
    (await textDublat(tx, model, vechi, nou)).map(({ camp, cale, ascunsa, scris }) => {
      const mesaj = scris ? t.validare.seoDublat : camp === "titlu" ? t.validare.titluCompusDublat : t.validare.descriereCompusaDublata;
      const pagina = ascunsa ? t.validare.paginaAscunsa.replace("{pagina}", () => cale) : cale;
      return [`seo.${camp}`, mesaj.replace("{pagina}", () => pagina)];
    }),
  );
}

/** Un slug nu poate fi al altui document din aceeași colecție. */
async function slugLiber(tx: Tx, colectie: string, slug: unknown, id: string | null): Promise<Erori> {
  const altul = await model(tx, colectie).findFirst({ where: { slug, ...(id ? { id: { not: id } } : {}) } });
  return altul ? { slug: t.validare.slugFolosit } : {};
}

/** Redirectul automat la schimbarea slugului, în aceeași tranzacție. */
async function mutaDacaSeSchimba(carlig: Carlig, nou: Doc, { vechi, tx }: Context) {
  const caleNoua = carlig.cale?.(nou);
  if (!caleNoua) return;
  await elibereazaAdresa(tx, caleNoua);
  const caleVeche = vechi && carlig.cale?.(vechi);
  if (caleVeche) await mutaAdresa(tx, caleVeche, caleNoua);
}

const imaginiCuAlt = (date: Record<string, unknown>): Erori => {
  if (!date.publicat) return {};
  const erori: Erori = {};
  (date.imagini as { alt: string }[] | undefined)?.forEach((imagine, i) => {
    if (!imagine.alt) erori[`imagini.${i}.alt`] = t.validare.alt;
  });
  for (const camp of ["imagine", "imagineDesktop", "imagineMobil"]) {
    const imagine = date[camp] as { alt: string } | null | undefined;
    if (imagine && !imagine.alt) erori[`${camp}.alt`] = t.validare.alt;
  }
  return erori;
};

const produseRepetate = (ids: string[]) => {
  const cantitati = new Map<string, number>();
  for (const id of ids) cantitati.set(id, (cantitati.get(id) ?? 0) + 1);
  return [...cantitati].map(([produsId, cantitate]) => ({ produsId, cantitate }));
};

const CAI_REZERVATE = /^\/(panou|api|media|og|_next)(\/|$)/;

/** Spune dacă la adresa dată răspunde acum o pagină. */
async function estePaginaReala(tx: Tx, cale: string): Promise<boolean> {
  if (Object.values(rute).some((r) => !r.cale.includes("[") && r.cale === cale)) return true;
  const slug = cale.slice(cale.lastIndexOf("/") + 1);
  const parinte = cale.slice(0, cale.lastIndexOf("/"));
  if (parinte === "/produs") return Boolean(await tx.produs.findFirst({ where: { slug, publicat: true } }));
  if (parinte === "/produse") return Boolean(await tx.categorie.findFirst({ where: { slug, publicat: true } }));
  if (parinte === "/blog") return Boolean(await tx.articol.findFirst({ where: { slug, stare: "PUBLICAT" } }));
  if (parinte === "/blog/categorie") return Boolean(await tx.categorieBlog.findFirst({ where: { slug } }));
  if (parinte === "/oferte") {
    const oferta = await tx.oferta.findFirst({ where: { slug, publicat: true } });
    return Boolean(oferta && !oferta.retrasaLa && oferta.incepeLa <= new Date());
  }
  return false;
}

const carlige: Record<IdSectiune, Carlig> = {
  produse: {
    model: "produs",
    ordine: [{ ordine: "asc" }, { nume: "asc" }],
    rand: (doc, nume) => ({
      id: doc.id,
      titlu: s(doc.nume),
      detalii: [
        nume.categorii.get(s(doc.categorieId)) ?? "",
        formatMarime(n(doc.volumMl), n(doc.unitati), { litru: "L", bucati: t.comun.buc }),
        n(doc.pret)
          ? `${formatLei(n(doc.pret))} ${t.comun.moneda}${n(doc.volumMl) ? ` (${formatLei(pretPeLitru(n(doc.pret), n(doc.volumMl), n(doc.unitati)))} ${t.comun.peLitru})` : ""}`
          : t.produs.laCerere,
        doc.tip === "PACHET" ? t.produs.tipuri.PACHET : `${n(doc.stoc)} ${t.produs.inStoc}`,
        ...(doc.tip !== "PACHET" && n(doc.stoc) <= n(doc.pragStocMic) ? [n(doc.stoc) ? t.produs.stocMic : t.produs.epuizat] : []),
      ],
      stare: publicare(doc),
      test: Boolean(doc.esteTest),
      imagine: (doc.imagini as { cheie: string }[])[0]?.cheie ?? null,
    }),
    cale: (doc) => `/produs/${s(doc.slug)}`,
    chei: { tip: ["tip", "componente"] },
    spreDoc: (date) => ({ ...date, sku: date.sku || s(date.slug).toUpperCase() }),
    async verifica(date, { id, vechi, tx }) {
      const erori: Erori = { ...(await slugLiber(tx, "produs", date.slug, id)), ...imaginiCuAlt(date) };
      const pret = n(date.pret);
      if (date.publicat && pret <= 0) erori.pret = t.validare.pretZero;
      // numai când prețul chiar se schimbă, ca o salvare de texte să nu fie oprită
      else if (id && pret !== vechi?.pret) {
        const oferta = await tx.oferta.findFirst({
          where: { ...filtruOferteNeincheiate(new Date()), tip: "SUMA_FIXA", produseIds: { has: id }, valoare: { gte: pret } },
        });
        if (oferta) erori.pret = t.validare.pretSubReducere.replace("{n}", () => oferta.nume);
      }
      const sku = s(date.sku) || s(date.slug).toUpperCase();
      if (await tx.produs.findFirst({ where: { sku, ...(id ? { id: { not: id } } : {}) } })) erori.sku = t.validare.skuFolosit;
      if (!(await tx.categorie.findUnique({ where: { id: s(date.categorieId) } }))) erori.categorieId = t.validare.alegere;
      // fiecare produs publicat are descrierea lui; numai când textul sau publicarea se schimbă
      const amprenta = amprentaText(s(date.descriere));
      if (date.publicat && amprenta && (!vechi?.publicat || vechi.descriere !== date.descriere)) {
        const altele = await tx.produs.findMany({
          where: { publicat: true, ...(id ? { id: { not: id } } : {}) },
          select: { nume: true, descriere: true },
        });
        const copie = altele.find((p) => amprentaText(p.descriere) === amprenta);
        if (copie) erori.descriere = t.validare.descriereCopiata.replace("{nume}", () => copie.nume);
      }
      if (date.tip === "PACHET") {
        const componente = date.componente as { produsId: string }[];
        if (!componente.length) erori.componente = t.validare.componente;
        const gasite = await tx.produs.findMany({ where: { id: { in: componente.map((c) => c.produsId) } } });
        componente.forEach((c, i) => {
          const produs = gasite.find((p) => p.id === c.produsId);
          if (!produs || produs.tip === "PACHET" || produs.id === id) erori[`componente.${i}.produsId`] = t.validare.componentaPachet;
        });
      }
      return erori;
    },
    async dupaSalvare(nou, context) {
      await mutaDacaSeSchimba(carlige.produse, nou, context);
      // istoricul arată că un preț afișat ca „vechi” a fost real (4.2)
      if (!context.vechi || context.vechi.pret !== nou.pret) {
        await context.tx.istoricPret.updateMany({
          where: { produsId: nou.id, OR: [{ panaLa: null }, { panaLa: { isSet: false } }] },
          data: { panaLa: new Date() },
        });
        await context.tx.istoricPret.create({ data: { produsId: nou.id, pret: n(nou.pret) } });
      }
    },
    async opresteStergerea(doc, tx) {
      const [pachet, oferta] = await Promise.all([
        tx.produs.findFirst({ where: { componente: { some: { produsId: doc.id } } } }),
        tx.oferta.findFirst({ where: { produseIds: { has: doc.id } } }),
      ]);
      return pachet || oferta ? t.validare.folosit : null;
    },
    dupaStergere: () => "/produse",
    etichete: (vechi, nou) => ["produse", "redirecturi", ...etichetaSlug("produs", vechi, nou)],
  },

  categorii: {
    model: "categorie",
    ordine: [{ ordine: "asc" }, { nume: "asc" }],
    rand: (doc) => ({ id: doc.id, titlu: s(doc.nume), detalii: [`/produse/${s(doc.slug)}`], stare: publicare(doc), test: Boolean(doc.esteTest) }),
    cale: (doc) => `/produse/${s(doc.slug)}`,
    verifica: async (date, { id, tx }) => ({ ...(await slugLiber(tx, "categorie", date.slug, id)), ...imaginiCuAlt(date) }),
    dupaSalvare: (nou, context) => mutaDacaSeSchimba(carlige.categorii, nou, context),
    opresteStergerea: async (doc, tx) => ((await tx.produs.count({ where: { categorieId: doc.id } })) ? t.validare.categorieCuProduse : null),
    dupaStergere: () => "/produse",
    etichete: (vechi, nou) => ["categorii", "produse", "redirecturi", ...etichetaSlug("categorie", vechi, nou)],
  },

  oferte: {
    model: "oferta",
    ordine: [{ ordine: "asc" }, { incepeLa: "desc" }],
    rand(doc) {
      const acum = new Date();
      const incepe = doc.incepeLa as Date;
      const termina = doc.seTerminaLa as Date | null;
      const stare = doc.retrasaLa ? "retrasa" : incepe > acum ? "programata" : termina && termina <= acum ? "incheiata" : "activa";
      return {
        id: doc.id,
        titlu: s(doc.nume),
        detalii: [
          t.oferta.tipuri[doc.tip as keyof typeof t.oferta.tipuri],
          `${formatData(incepe)} – ${termina ? formatData(termina) : "…"}`,
          t.oferta.stari[stare],
        ],
        stare: publicare(doc),
        test: Boolean(doc.esteTest),
      };
    },
    cale: (doc) => `/oferte/${s(doc.slug)}`,
    dinDoc: (doc) => ({
      ...doc,
      procent: doc.tip === "PROCENT" ? doc.valoare : null,
      sumaBucata: doc.tip === "SUMA_FIXA" ? doc.valoare : null,
      pretPachet: doc.tip === "PRET_PACHET" ? doc.valoare : null,
      produse: produseRepetate(doc.produseIds as string[]),
      retrasa: Boolean(doc.retrasaLa),
    }),
    spreDoc(date, vechi) {
      const { procent, sumaBucata, pretPachet, produse, retrasa, ...rest } = date;
      const lista = (produse as { produsId: string; cantitate: number }[]) ?? [];
      return {
        ...rest,
        valoare: rest.tip === "PROCENT" ? procent : rest.tip === "SUMA_FIXA" ? sumaBucata : rest.tip === "PRET_PACHET" ? pretPachet : 0,
        // la pachetul cu preț fix, cantitatea se păstrează prin repetarea produsului
        produseIds:
          rest.tip === "PRET_PACHET"
            ? lista.flatMap((l) => Array<string>(l.cantitate).fill(l.produsId))
            : [...new Set(lista.map((l) => l.produsId))],
        retrasaLa: retrasa ? ((vechi?.retrasaLa as Date | null) ?? new Date()) : null,
        inlocuitor: retrasa && rest.inlocuitor ? cheieCale(s(rest.inlocuitor)) : null,
      };
    },
    chei: {
      tip: ["tip", "valoare", "produseIds", "cumperi", "primesti"],
      procent: ["valoare"],
      sumaBucata: ["valoare"],
      pretPachet: ["valoare"],
      produse: ["produseIds"],
      retrasa: ["retrasaLa", "inlocuitor"],
    },
    async verifica(date, { id, vechi, tx }) {
      const erori: Erori = { ...(await slugLiber(tx, "oferta", date.slug, id)), ...imaginiCuAlt(date) };
      const lista = (date.produse as { produsId: string; cantitate: number }[]) ?? [];
      if (!lista.length) erori.produse = t.validare.produseOferta;
      else if (date.tip === "PRET_PACHET" && lista.reduce((suma, l) => suma + l.cantitate, 0) < 2) erori.produse = t.validare.pachetDouaProduse;
      if (date.tip === "PRET_PACHET" && n(date.pretPachet) <= 0) erori.pretPachet = t.validare.pretZero;
      // o ofertă încheiată sau retrasă se poate salva fără să-i fie corectată suma,
      // dacă nu s-a umblat la ea: prețul produsului a putut scădea între timp
      const inVigoare = !date.retrasa && !(date.seTerminaLa && (date.seTerminaLa as Date) <= new Date());
      const reducereSchimbata =
        !vechi ||
        vechi.tip !== date.tip ||
        vechi.valoare !== date.sumaBucata ||
        lista.some((l) => !(vechi.produseIds as string[]).includes(l.produsId));
      if (date.tip === "SUMA_FIXA" && lista.length && (inVigoare || reducereSchimbata)) {
        const alese = await tx.produs.findMany({ where: { id: { in: lista.map((l) => l.produsId) } } });
        const suma = n(date.sumaBucata);
        if (suma <= 0 || alese.some((p) => suma >= n(p.pret))) erori.sumaBucata = t.validare.reducerePestePret;
      }
      const termina = date.seTerminaLa as Date | null;
      if (termina && termina <= (date.incepeLa as Date)) erori.seTerminaLa = t.validare.interval;
      const inlocuitor = s(date.inlocuitor);
      if (date.retrasa && inlocuitor) {
        const cale = cheieCale(inlocuitor);
        if (!caleInterna(inlocuitor) || !caleInterna(cale) || cale === `/oferte/${s(date.slug)}` || CAI_REZERVATE.test(cale)) {
          erori.inlocuitor = t.validare.cale;
        }
      }
      return erori;
    },
    async dupaSalvare(nou, context) {
      const cale = `/oferte/${s(nou.slug)}`;
      await mutaDacaSeSchimba(carlige.oferte, nou, context);
      // retrasă: adresa trimite mai departe; revenită: redirectul dispare odată cu eliberarea de mai sus
      if (nou.retrasaLa) await mutaAdresa(context.tx, cale, s(nou.inlocuitor) || "/oferte");
    },
    dupaStergere: () => "/oferte",
    etichete: (vechi, nou) => ["oferte", "bannere", "produse", "redirecturi", ...etichetaSlug("oferta", vechi, nou)],
  },

  bannere: {
    model: "banner",
    ordine: [{ pozitie: "asc" }, { ordine: "asc" }],
    rand: (doc) => ({
      id: doc.id,
      titlu: s(doc.titlu),
      detalii: [
        t.banner.pozitii[doc.pozitie as keyof typeof t.banner.pozitii] ?? s(doc.pozitie),
        `${formatData(doc.incepeLa as Date)} – ${doc.seTerminaLa ? formatData(doc.seTerminaLa as Date) : "…"}`,
        t.banner.stari[
          (doc.incepeLa as Date) > new Date() ? "programata" : doc.seTerminaLa && (doc.seTerminaLa as Date) <= new Date() ? "incheiata" : "activa"
        ],
      ],
      stare: publicare(doc),
      test: Boolean(doc.esteTest),
      imagine: (doc.imagineDesktop as { cheie: string }).cheie,
    }),
    async verifica(date) {
      const erori = imaginiCuAlt(date);
      if (!caleInterna(s(date.catre))) erori.catre = t.validare.cale;
      const termina = date.seTerminaLa as Date | null;
      if (termina && termina <= (date.incepeLa as Date)) erori.seTerminaLa = t.validare.interval;
      return erori;
    },
    spreDoc: (date) => ({ ...date, ofertaId: date.ofertaId || null }),
    etichete: () => ["bannere"],
  },

  zone: {
    model: "zonaLivrare",
    ordine: [{ ordine: "asc" }, { nume: "asc" }],
    rand: (doc) => ({
      id: doc.id,
      titlu: s(doc.nume),
      detalii: [`${formatLei(n(doc.cost))} ${t.comun.moneda}`, (doc.localitati as string[]).join(", "), s(doc.termen)],
      stare: doc.activa ? { text: t.comun.publicat, ton: "succes" } : { text: t.comun.ciorna, ton: "neutru" },
      test: Boolean(doc.esteTest),
    }),
    spreDoc: (date) => ({ ...date, comandaMinima: date.comandaMinima ?? 0 }),
    async verifica(date, { id, tx }) {
      const erori: Erori = {};
      if (await tx.zonaLivrare.findFirst({ where: { nume: s(date.nume), ...(id ? { id: { not: id } } : {}) } })) erori.nume = t.validare.unic;
      (date.intervale as { deLa: string; panaLa: string }[]).forEach((i, index) => {
        const ora = /^([01]\d|2[0-3]):[0-5]\d$/;
        if (!ora.test(i.deLa)) erori[`intervale.${index}.deLa`] = t.validare.ora;
        if (!ora.test(i.panaLa)) erori[`intervale.${index}.panaLa`] = t.validare.ora;
        else if (i.panaLa <= i.deLa) erori[`intervale.${index}.panaLa`] = t.validare.interval;
      });
      return erori;
    },
    async dupaSalvare(nou, { tx }) {
      if (nou.implicita) await tx.zonaLivrare.updateMany({ where: { id: { not: nou.id } }, data: { implicita: false } });
    },
    etichete: () => ["zone"],
  },

  companii: {
    model: "companie",
    ordine: { denumire: "asc" },
    rand: (doc) => ({
      id: doc.id,
      titlu: s(doc.denumire),
      detalii: [`IDNO ${s(doc.idno)}`, n(doc.reducereProcent) ? `−${n(doc.reducereProcent)}%` : ""],
      test: Boolean(doc.esteTest),
    }),
    async verifica(date, { id, tx }) {
      const erori: Erori = {};
      if (!/^\d{13}$/.test(s(date.idno))) erori.idno = t.validare.idno;
      else if (await tx.companie.findFirst({ where: { idno: s(date.idno), ...(id ? { id: { not: id } } : {}) } })) erori.idno = t.validare.unic;
      return erori;
    },
    opresteStergerea: async (doc, tx) => ((await tx.client.count({ where: { companieId: doc.id } })) ? t.validare.folosit : null),
    etichete: () => [],
  },

  clienti: {
    model: "client",
    ordine: { creatLa: "desc" },
    rand: (doc, nume) => ({
      id: doc.id,
      titlu: s(doc.nume),
      detalii: [s(doc.telefon), s(doc.email), nume.companii.get(s(doc.companieId)) ?? ""],
      test: Boolean(doc.esteTest),
    }),
    spreDoc: (date, vechi) => ({
      ...date,
      telefon: normalizeazaTelefon(s(date.telefon)) ?? s(date.telefon),
      companieId: date.companieId || null,
      // indexul unic este parțial: numai textele trebuie să fie diferite
      email: s(date.email).toLowerCase() || null,
      acordMarketingLa: date.acordMarketing ? ((vechi?.acordMarketingLa as Date | null) ?? new Date()) : null,
    }),
    chei: { acordMarketing: ["acordMarketing", "acordMarketingLa"] },
    async verifica(date, { id, tx }) {
      const erori: Erori = {};
      const telefon = normalizeazaTelefon(s(date.telefon));
      if (!telefon) erori.telefon = t.validare.telefon;
      else if (await tx.client.findFirst({ where: { telefon, ...(id ? { id: { not: id } } : {}) } })) erori.telefon = t.validare.unic;
      const email = s(date.email).toLowerCase();
      if (email && !emailValid(email)) erori.email = t.validare.email;
      else if (email && (await tx.client.findFirst({ where: { email, ...(id ? { id: { not: id } } : {}) } }))) erori.email = t.validare.unic;
      return erori;
    },
    etichete: () => [],
  },

  articole: {
    model: "articol",
    ordine: { creatLa: "desc" },
    rand: (doc, nume) => ({
      id: doc.id,
      titlu: s(doc.titlu),
      detalii: [nume.categoriiBlog.get(s(doc.categorieId)) ?? "", nume.autori.get(s(doc.autorId)) ?? ""],
      stare: doc.stare === "PUBLICAT" ? { text: t.comun.publicat, ton: "succes" } : { text: t.comun.ciorna, ton: "neutru" },
      test: Boolean(doc.esteTest),
    }),
    cale: (doc) => `/blog/${s(doc.slug)}`,
    spreDoc: (date, vechi) => ({
      ...date,
      publicatLa: date.stare === "PUBLICAT" ? ((vechi?.publicatLa as Date | null) ?? new Date()) : ((vechi?.publicatLa as Date | null) ?? null),
    }),
    chei: { stare: ["stare", "publicatLa"] },
    async verifica(date, { id, tx }) {
      const erori: Erori = {
        ...(await slugLiber(tx, "articol", date.slug, id)),
        ...imaginiCuAlt({ ...date, publicat: date.stare === "PUBLICAT" }),
      };
      // /blog/categorie este pagina categoriilor, nu un articol
      if (date.slug === "categorie") erori.slug = t.validare.slugFolosit;
      const autor = await tx.autor.findUnique({ where: { id: s(date.autorId) } });
      if (!autor) erori.autorId = t.validare.alegere;
      // un articol nu se publică sub autorul-înlocuitor
      else if (date.stare === "PUBLICAT" && autor.nume.includes(DE_COMPLETAT)) erori.autorId = t.validare.autorLipsa;
      if (!(await tx.categorieBlog.findUnique({ where: { id: s(date.categorieId) } }))) erori.categorieId = t.validare.alegere;
      return erori;
    },
    dupaSalvare: (nou, context) => mutaDacaSeSchimba(carlige.articole, nou, context),
    dupaStergere: () => "/blog",
    etichete: (vechi, nou) => ["articole", "redirecturi", ...etichetaSlug("articol", vechi, nou)],
  },

  "categorii-articole": {
    model: "categorieBlog",
    ordine: { nume: "asc" },
    rand: (doc) => ({ id: doc.id, titlu: s(doc.nume), detalii: [`/blog/categorie/${s(doc.slug)}`], test: Boolean(doc.esteTest) }),
    cale: (doc) => `/blog/categorie/${s(doc.slug)}`,
    verifica: (date, { id, tx }) => slugLiber(tx, "categorieBlog", date.slug, id),
    dupaSalvare: (nou, context) => mutaDacaSeSchimba(carlige["categorii-articole"], nou, context),
    opresteStergerea: async (doc, tx) => ((await tx.articol.count({ where: { categorieId: doc.id } })) ? t.validare.folosit : null),
    dupaStergere: () => "/blog",
    etichete: (vechi, nou) => ["articole", "redirecturi", ...etichetaSlug("categorie-blog", vechi, nou)],
  },

  autori: {
    model: "autor",
    ordine: { nume: "asc" },
    rand: (doc) => ({ id: doc.id, titlu: s(doc.nume), detalii: [s(doc.functie)], test: Boolean(doc.esteTest) }),
    verifica: (date, { id, tx }) => slugLiber(tx, "autor", date.slug, id),
    opresteStergerea: async (doc, tx) => ((await tx.articol.count({ where: { autorId: doc.id } })) ? t.validare.folosit : null),
    etichete: () => ["articole"],
  },

  pagini: {
    model: "paginaStatica",
    ordine: { slug: "asc" },
    // paginile de listare au numai texte pentru Google: restul câmpurilor sunt ascunse
    spreDoc: (date) => ({
      ...date,
      titlu: date.titlu ?? t.pagina.pagini[date.slug as keyof typeof t.pagina.pagini],
      continut: date.continut ?? "",
    }),
    rand: (doc) => ({
      id: doc.id,
      titlu: s(doc.titlu),
      detalii: [t.pagina.pagini[doc.slug as keyof typeof t.pagina.pagini] ?? s(doc.slug)],
      test: Boolean(doc.esteTest),
    }),
    verifica: (date, { id, tx }) => slugLiber(tx, "paginaStatica", date.slug, id),
    etichete: (vechi, nou) => ["pagini", ...etichetaSlug("pagina", vechi, nou)],
  },

  redirecturi: {
    model: "redirect",
    ordine: { creatLa: "desc" },
    rand: (doc) => ({
      id: doc.id,
      titlu: s(doc.deLa),
      detalii: [`→ ${s(doc.catre)}`, formatData(doc.creatLa as Date)],
      stare: { text: doc.automat ? t.redirect.automat : t.redirect.manual, ton: "neutru" },
      test: false,
    }),
    spreDoc: (date) => ({ deLa: cheieCale(s(date.deLa)), catre: cheieCale(s(date.catre)), automat: false }),
    chei: { deLa: ["deLa", "automat"], catre: ["catre", "automat"] },
    async verifica(date, { id, tx }) {
      const erori: Erori = {};
      const [deLa, catre] = [cheieCale(s(date.deLa)), cheieCale(s(date.catre))];
      if (!s(date.deLa).startsWith("/")) erori.deLa = t.validare.cale;
      else if (CAI_REZERVATE.test(deLa)) erori.deLa = t.validare.redirectRezervata;
      else if (await estePaginaReala(tx, deLa)) erori.deLa = t.validare.redirectPublicata;
      else if (await tx.redirect.findFirst({ where: { deLa, ...(id ? { id: { not: id } } : {}) } })) erori.deLa = t.validare.unic;
      if (!caleInterna(s(date.catre)) || !caleInterna(catre) || CAI_REZERVATE.test(catre)) erori.catre = t.validare.cale;
      else if (deLa === catre) erori.catre = t.validare.redirectSine;
      else {
        // se urmează lanțul de la destinație: dacă ajunge înapoi aici, ar fi o buclă
        let tinta = catre;
        for (let pas = 0; pas < 20; pas++) {
          const urmator = await tx.redirect.findUnique({ where: { deLa: tinta } });
          if (!urmator || urmator.id === id) break;
          tinta = urmator.catre;
          if (tinta === deLa) {
            erori.catre = t.validare.redirectCiclu;
            break;
          }
        }
      }
      return erori;
    },
    async dupaSalvare(nou, { tx }) {
      // fără lanțuri: destinația ajunge direct la capăt, iar ce trimitea spre sursă la fel
      let tinta = s(nou.catre);
      for (let pas = 0; pas < 20; pas++) {
        const urmator = await tx.redirect.findUnique({ where: { deLa: tinta } });
        if (!urmator) break;
        tinta = urmator.catre;
      }
      if (tinta !== nou.catre) await tx.redirect.update({ where: { id: nou.id }, data: { catre: tinta } });
      await tx.redirect.updateMany({ where: { catre: s(nou.deLa) }, data: { catre: tinta } });
    },
    etichete: () => ["redirecturi"],
  },

  "cereri-oferta": {
    model: "cerereOferta",
    ordine: { creatLa: "desc" },
    rand: (doc) => ({
      id: doc.id,
      titlu: s(doc.companie),
      detalii: [s(doc.persoana), s(doc.telefon), formatDataOra(doc.creatLa as Date)],
      stare: { text: t.cereri.stari[doc.stare as keyof typeof t.cereri.stari], ton: doc.stare === "NOUA" ? "atentie" : "neutru" },
      test: Boolean(doc.esteTest),
    }),
    etichete: () => [],
  },
  mesaje: {
    model: "mesajContact",
    ordine: { creatLa: "desc" },
    rand: (doc) => ({
      id: doc.id,
      titlu: s(doc.nume),
      detalii: [s(doc.contact), formatDataOra(doc.creatLa as Date)],
      stare: { text: t.cereri.stari[doc.stare as keyof typeof t.cereri.stari], ton: doc.stare === "NOUA" ? "atentie" : "neutru" },
      test: Boolean(doc.esteTest),
    }),
    etichete: () => [],
  },
  retururi: {
    model: "cerereRetur",
    ordine: { creatLa: "desc" },
    rand: (doc) => ({
      id: doc.id,
      titlu: `${t.cereri.comanda} ${n(doc.comandaNumar)}`,
      detalii: [s(doc.nume), s(doc.telefon), formatDataOra(doc.creatLa as Date)],
      stare: { text: t.cereri.stari[doc.stare as keyof typeof t.cereri.stari], ton: doc.stare === "NOUA" ? "atentie" : "neutru" },
      test: Boolean(doc.esteTest),
    }),
    etichete: () => [],
  },
};

/** Numele afișate în locul ID-urilor. */
export async function optiuni(surse: SursaOptiuni[]): Promise<Partial<Record<SursaOptiuni, Optiune[]>>> {
  await cereRol(["ADMINISTRATOR", "EDITOR", "OPERATOR"]);
  const citiri: Record<SursaOptiuni, () => Promise<Optiune[]>> = {
    categorii: async () => (await prisma.categorie.findMany({ orderBy: { ordine: "asc" } })).map((d) => ({ valoare: d.id, eticheta: d.nume })),
    produse: async () => (await prisma.produs.findMany({ orderBy: { nume: "asc" } })).map((d) => ({ valoare: d.id, eticheta: d.nume })),
    oferte: async () => (await prisma.oferta.findMany({ orderBy: { nume: "asc" } })).map((d) => ({ valoare: d.id, eticheta: d.nume })),
    autori: async () => (await prisma.autor.findMany({ orderBy: { nume: "asc" } })).map((d) => ({ valoare: d.id, eticheta: d.nume })),
    categoriiBlog: async () => (await prisma.categorieBlog.findMany({ orderBy: { nume: "asc" } })).map((d) => ({ valoare: d.id, eticheta: d.nume })),
    companii: async () => (await prisma.companie.findMany({ orderBy: { denumire: "asc" } })).map((d) => ({ valoare: d.id, eticheta: d.denumire })),
  };
  return Object.fromEntries(await Promise.all(surse.map(async (sursa) => [sursa, await citiri[sursa]()])));
}

export async function lista(sectiune: IdSectiune): Promise<Rand[]> {
  await cereRol(entitati[sectiune].vede);
  const carlig = carlige[sectiune];
  const [docuri, numeDupaId] = await Promise.all([
    model(prisma, carlig.model).findMany({ orderBy: carlig.ordine, take: 500 }),
    optiuni(["categorii", "autori", "categoriiBlog", "companii"]),
  ]);
  const nume = Object.fromEntries(
    Object.entries(numeDupaId).map(([sursa, valori]) => [sursa, new Map(valori.map((o) => [o.valoare, o.eticheta]))]),
  );
  return docuri.map((doc) => carlig.rand(doc, nume));
}

export type Document = {
  id: string | null;
  titlu: string;
  valori: Valori;
  /** Numele câmpurilor pe care rolul curent le poate schimba. */
  editabile: string[];
  poateSterge: boolean;
  cale: string | null;
  /** Informații numai de citit, deasupra formularului (cereri). */
  informatii: { eticheta: string; valoare: string }[];
};

/** Câmpurile pe care le poate scrie un rol, la adăugare sau la modificare. */
function editabile(sectiune: IdSectiune, rol: Utilizator["rol"], nou: boolean): Camp[] {
  const entitate = entitati[sectiune];
  if (!are(rol, nou ? entitate.creeaza : entitate.scrie)) return [];
  return campurile(sectiune).filter(
    (camp) => are(rol, camp.scriu ?? entitate.scrieImplicit ?? entitate.scrie) && (nou || !camp.doarLaCreare),
  );
}

function informatiiCerere(sectiune: IdSectiune, doc: Doc): Document["informatii"] {
  const c = t.cereri;
  const randuri: Record<string, [string, unknown][]> = {
    "cereri-oferta": [
      [c.companie, doc.companie],
      ["IDNO", doc.idno],
      [c.persoana, doc.persoana],
      [c.telefon, doc.telefon],
      [c.email, doc.email],
      [c.angajati, doc.angajati],
      [c.mesaj, doc.mesaj],
    ],
    mesaje: [
      [c.nume, doc.nume],
      [c.contact, doc.contact],
      [c.mesaj, doc.mesaj],
    ],
    retururi: [
      [c.comanda, doc.comandaNumar],
      [c.legata, doc.comandaId ? t.comun.da : t.comun.nu],
      [c.nume, doc.nume],
      [c.telefon, doc.telefon],
      [c.email, doc.email],
      [c.produse, (doc.linii as { nume: string; cantitate: number }[] | undefined)?.map((l) => `${l.cantitate} × ${l.nume}`).join(", ")],
      [c.motiv, doc.motiv],
    ],
  };
  const lista = randuri[sectiune];
  if (!lista) return [];
  return [[c.primita, formatDataOra(doc.creatLa as Date)] as [string, unknown], ...lista]
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([eticheta, v]) => ({ eticheta, valoare: String(v) }));
}

/** `id` este `null` pentru o înregistrare nouă. Întoarce `null` dacă nu există. */
export async function citeste(sectiune: IdSectiune, id: string | null): Promise<Document | null> {
  const entitate = entitati[sectiune];
  const utilizator = await cereRol(id ? entitate.vede : entitate.creeaza);
  const carlig = carlige[sectiune];
  const nou = id === null;

  if (nou) {
    const valori = valoriGoale(campurile(sectiune));
    if ("esteTest" in valori) valori.esteTest = utilizator.esteTest;
    if ("incepeLa" in valori) valori.incepeLa = pentruCampDataOra(new Date());
    return {
      id: null,
      titlu: "",
      valori,
      editabile: editabile(sectiune, utilizator.rol, true).map((c) => c.nume),
      poateSterge: false,
      cale: null,
      informatii: [],
    };
  }

  if (!/^[0-9a-f]{24}$/.test(id)) return null;
  const doc = await model(prisma, carlig.model).findUnique({ where: { id } });
  if (!doc) return null;
  return {
    id,
    titlu: s(doc.nume) || s(doc.titlu) || s(doc.denumire) || s(doc.deLa) || s(doc.companie),
    valori: valoriDin(campurile(sectiune), carlig.dinDoc?.(doc) ?? doc),
    editabile: editabile(sectiune, utilizator.rol, false).map((c) => c.nume),
    poateSterge: are(utilizator.rol, entitate.sterge),
    cale: (doc.publicat === true || doc.stare === "PUBLICAT") && carlig.cale ? carlig.cale(doc) : null,
    informatii: informatiiCerere(sectiune, doc),
  };
}

/** Titlul și descrierea cu care ar apărea în Google ce e acum în formular. */
export async function previzualizareSeo(sectiune: IdSectiune, id: string | null, valori: Valori) {
  const entitate = entitati[sectiune];
  await cereRol(id ? entitate.vede : entitate.creeaza);
  const carlig = carlige[sectiune];
  if (!areSeo(carlig.model)) return null;
  const vechi = id && /^[0-9a-f]{24}$/.test(id) ? await model(prisma, carlig.model).findUnique({ where: { id } }) : null;
  // un câmp greșit sau încă necompletat nu oprește previzualizarea: rămâne ce era salvat
  const date: Record<string, unknown> = {};
  for (const camp of campurile(sectiune)) {
    const rezultat = valideaza([camp], valori);
    if (!Object.keys(rezultat.erori).length) date[camp.nume] = rezultat.date[camp.nume];
  }
  const complet = carlig.spreDoc?.(date, vechi) ?? date;
  const scrise = Object.fromEntries(Object.entries(complet).filter(([, v]) => v !== undefined));
  const pagina = paginaSeo(carlig.model, { ...vechi, ...scrise }, await produseDupaId(prisma));
  return pagina && { titlu: pagina.titlu, descriere: pagina.descriere, cale: pagina.cale };
}

const identice = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Conflictul de cheie unică, când două salvări se întâmplă în același timp. */
function refuzLaDublura(eroare: unknown): never {
  if ((eroare as { code?: string }).code === "P2002") throw new Refuz(t.validare.unic);
  throw eroare;
}

/**
 * Salvează un document. `initiale` sunt valorile cu care s-a deschis
 * formularul: se scriu numai câmpurile pe care omul le-a schimbat, ca să nu
 * fie șterse modificările făcute între timp de altcineva sau de o comandă.
 */
export async function salveaza(sectiune: IdSectiune, id: string | null, valori: Valori, initiale: Valori) {
  const entitate = entitati[sectiune];
  const utilizator = await cereRol(id ? entitate.scrie : entitate.creeaza);
  if (id !== null && !/^[0-9a-f]{24}$/.test(id)) throw new Refuz(t.negasit.titlu);
  const carlig = carlige[sectiune];
  const campuri = campurile(sectiune);
  const permise = editabile(sectiune, utilizator.rol, id === null);

  return inTranzactie(prisma, async (tx) => {
    const vechi = id ? await model(tx, carlig.model).findUnique({ where: { id } }) : null;
    if (id && !vechi) throw new Refuz(t.negasit.titlu);

    const curente = vechi ? valoriDin(campuri, carlig.dinDoc?.(vechi) ?? vechi) : valoriGoale(campuri);
    const schimbate = permise.filter((c) => !vechi || !identice(valori?.[c.nume], initiale?.[c.nume]));
    if (vechi && !schimbate.length) return { id: vechi.id, etichete: [] as string[] };
    const combinate = { ...curente, ...Object.fromEntries(schimbate.map((c) => [c.nume, valori?.[c.nume] ?? null])) };

    const { date, erori } = valideaza(campuri, combinate);
    if (Object.keys(erori).length) throw new Refuz(t.comun.erori, erori);
    const altele = (await carlig.verifica?.(date, { id, vechi, tx })) ?? {};
    if (Object.keys(altele).length) throw new Refuz(t.comun.erori, altele);

    const complet = carlig.spreDoc?.(date, vechi) ?? date;
    // la modificare, numai cheile atinse de câmpurile schimbate
    const chei = vechi
      ? new Set(schimbate.flatMap((c) => carlig.chei?.[c.nume] ?? [c.nume]))
      : new Set(Object.keys(complet));
    const deScris = Object.fromEntries(Object.entries(complet).filter(([cheie]) => chei.has(cheie) && complet[cheie] !== undefined));
    // câmpurile numerice obligatorii în schemă nu primesc null
    for (const camp of campuri) {
      if (camp.tip === "intreg" && camp.implicit !== undefined && camp.nume in deScris) deScris[camp.nume] ??= camp.implicit;
      if (camp.tip === "bani" && camp.nume === "garantie" && camp.nume in deScris) deScris[camp.nume] ??= 0;
    }
    if (carlig.model === "produs") {
      if (!vechi) deScris.pret ??= 0;
      // stocul se schimbă numai dacă nimeni nu l-a schimbat între timp
      if (vechi && "stoc" in deScris && String(vechi.stoc) !== String(initiale?.stoc)) {
        throw new Refuz(t.validare.stocSchimbat.replace("{n}", String(vechi.stoc)), {
          stoc: t.validare.stocSchimbat.replace("{n}", String(vechi.stoc)),
        });
      }
    }

    // textele pentru Google se pot compune din orice câmp, nu doar din cele scrise de mână
    const dubluri = await seoDublat(tx, carlig.model, vechi, { ...vechi, ...deScris });
    if (Object.keys(dubluri).length) throw new Refuz(t.comun.erori, dubluri);

    const delegat = model(tx, carlig.model);
    const nou = await (vechi ? delegat.update({ where: { id: vechi.id }, data: deScris }) : delegat.create({ data: deScris })).catch(
      refuzLaDublura,
    );
    await carlig.dupaSalvare?.(nou, { id, vechi, tx });
    await tx.jurnal.create({
      data: {
        utilizatorId: utilizator.id,
        actiune: vechi ? "modificare" : "creare",
        model: sectiune,
        documentId: nou.id,
        detalii: { titlu: s(nou.nume) || s(nou.titlu) || s(nou.denumire) || s(nou.deLa) || s(nou.companie), campuri: [...chei] },
      },
    });
    return { id: nou.id, etichete: carlig.etichete(vechi, nou) };
  });
}

export async function sterge(sectiune: IdSectiune, id: string) {
  const utilizator = await cereRol(entitati[sectiune].sterge);
  if (!/^[0-9a-f]{24}$/.test(id)) throw new Refuz(t.negasit.titlu);
  const carlig = carlige[sectiune];

  return inTranzactie(prisma, async (tx) => {
    const doc = await model(tx, carlig.model).findUnique({ where: { id } });
    if (!doc) throw new Refuz(t.negasit.titlu);
    const oprire = await carlig.opresteStergerea?.(doc, tx);
    if (oprire) throw new Refuz(oprire);

    await model(tx, carlig.model).delete({ where: { id } });
    // o pagină care a existat trimite spre lista ei, ca linkurile vechi să nu dea 404
    const cale = carlig.cale?.(doc);
    const spre = carlig.dupaStergere?.(doc);
    if (cale && spre && (doc.publicat === true || doc.stare === "PUBLICAT" || sectiune === "categorii-articole")) {
      await mutaAdresa(tx, cale, spre);
    }
    await tx.jurnal.create({
      data: {
        utilizatorId: utilizator.id,
        actiune: "stergere",
        model: sectiune,
        documentId: id,
        detalii: { titlu: s(doc.nume) || s(doc.titlu) || s(doc.denumire) || s(doc.deLa) || s(doc.companie) },
      },
    });
    return { etichete: carlig.etichete(doc, null) };
  });
}
