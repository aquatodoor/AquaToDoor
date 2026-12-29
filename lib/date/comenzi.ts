import "server-only";
/**
 * Comenzile în panou. Scrierea comenzii și a stocului este în tranzactii.ts;
 * aici sunt drepturile, citirile și datele pentru ecrane.
 */
import type { MetodaPlata, StareComanda, StarePlata } from "@prisma/client";
import { panou as t } from "@/dictionare/panou";
import { emailValid, etichetaInterval, ultimaZiDeLivrare, verificaLivrarea } from "@/lib/comenzi/reguli";
import { drept } from "@/lib/roluri";
import { cereRol } from "@/lib/auth/sesiune";
import { formatLei } from "@/lib/preturi/format";
import { dinLocal, pentruCampData } from "@/lib/timp";
import { prisma } from "./client";
import { Refuz } from "./panou";
import { normalizeazaTelefon } from "./telefon";
import {
  creeazaComanda,
  EroareComanda,
  previzualizeazaComanda,
  schimbaStareComanda,
  tranzitii,
  type DateComanda,
} from "./tranzactii";

export const stariComanda: StareComanda[] = ["NOUA", "CONFIRMATA", "IN_LIVRARE", "LIVRATA", "ANULATA", "RETURNATA"];
const metode: MetodaPlata[] = ["NUMERAR_LA_LIVRARE", "CARD_LA_LIVRARE", "TRANSFER"];

export async function listaComenzi(stare?: string) {
  await cereRol(drept.vanzare);
  const filtru = stariComanda.find((s) => s === stare);
  const comenzi = await prisma.comanda.findMany({
    where: filtru ? { stare: filtru } : {},
    orderBy: { creatLa: "desc" },
    take: 200,
  });
  return comenzi.map((c) => ({
    id: c.id,
    numar: c.numar,
    nume: c.nume,
    telefon: c.telefon,
    total: c.total,
    stare: c.stare,
    creatLa: c.creatLa,
    livrareData: c.livrareData,
    livrareInterval: c.livrareInterval,
    zona: c.zonaNume,
    esteTest: c.esteTest,
  }));
}

export async function citesteComanda(id: string) {
  await cereRol(drept.vanzare);
  if (!/^[0-9a-f]{24}$/.test(id)) return null;
  const c = await prisma.comanda.findUnique({ where: { id } });
  if (!c) return null;
  const autori = await prisma.user.findMany({
    where: { id: { in: c.istoric.map((i) => i.deCatre).filter((v): v is string => Boolean(v)) } },
  });
  const nume = new Map(autori.map((u) => [u.id, u.name]));
  return {
    ...c,
    istoric: c.istoric.map((i) => ({ ...i, deCatre: i.deCatre ? (nume.get(i.deCatre) ?? null) : null })),
    urmatoare: tranzitii[c.stare],
  };
}

export type ComandaCitita = NonNullable<Awaited<ReturnType<typeof citesteComanda>>>;

/** Ce se poate alege într-o comandă nouă. */
export async function optiuniComanda() {
  await cereRol(drept.vanzare);
  const [produse, zone, companii] = await Promise.all([
    prisma.produs.findMany({ where: { publicat: true }, orderBy: [{ ordine: "asc" }, { nume: "asc" }] }),
    prisma.zonaLivrare.findMany({ where: { activa: true }, orderBy: [{ implicita: "desc" }, { ordine: "asc" }] }),
    prisma.companie.findMany({ orderBy: { denumire: "asc" } }),
  ]);
  return {
    produse: produse.map((p) => ({ id: p.id, nume: p.nume, pret: p.pret, stoc: p.tip === "PACHET" ? null : p.stoc })),
    zone: zone.map((z) => ({
      id: z.id,
      nume: z.nume,
      intervale: [...new Set(z.intervale.map(etichetaInterval))],
    })),
    companii: companii.map((c) => ({ id: c.id, denumire: c.denumire })),
    azi: pentruCampData(new Date()),
    ultima: ultimaZiDeLivrare(),
  };
}

export type OptiuniComanda = Awaited<ReturnType<typeof optiuniComanda>>;

export type FormularComanda = {
  cheie: string;
  nume: string;
  telefon: string;
  email: string;
  companieId: string;
  localitate: string;
  strada: string;
  detalii: string;
  zonaId: string;
  data: string;
  interval: string;
  plata: string;
  observatii: string;
  linii: { produsId: string; cantitate: string }[];
};

async function dinFormular(f: FormularComanda, complet: boolean): Promise<DateComanda> {
  const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 500) : "");
  const erori: Record<string, string> = {};
  const linii = (Array.isArray(f.linii) ? f.linii.slice(0, 50) : [])
    .filter((l) => text(l.produsId))
    .map((l) => ({ produsId: text(l.produsId), cantitate: Number(text(l.cantitate)) }));
  if (!linii.length) erori.linii = t.comenzi.erori.gol;
  if (linii.some((l) => !/^[0-9a-f]{24}$/.test(l.produsId) || !Number.isInteger(l.cantitate) || l.cantitate < 1 || l.cantitate > 1000)) {
    erori.linii = t.validare.intreg;
  }
  if (!/^[0-9a-f]{24}$/.test(text(f.zonaId))) erori.zonaId = t.comenzi.erori.zona;

  const telefon = normalizeazaTelefon(text(f.telefon));
  const data = dinLocal(text(f.data));
  if (complet) {
    for (const camp of ["nume", "localitate", "strada", "interval"] as const) if (!text(f[camp])) erori[camp] = t.validare.obligatoriu;
    if (!telefon) erori.telefon = t.validare.telefon;
    if (!data) erori.data = t.validare.data;
    if (!metode.includes(f.plata as MetodaPlata)) erori.plata = t.validare.alegere;
    if (text(f.email) && !emailValid(text(f.email))) erori.email = t.validare.email;
    // aceleași reguli ca la scrierea comenzii, aici ca toate greșelile să apară odată
    const zona = !erori.zonaId ? await prisma.zonaLivrare.findUnique({ where: { id: text(f.zonaId) } }) : null;
    if (zona && data && text(f.interval)) {
      const problema = verificaLivrarea(data, text(f.interval), zona);
      if (problema) erori[problema.camp] = mesajComanda(problema.cod, "detalii" in problema ? problema.detalii : "");
    }
  }
  if (Object.keys(erori).length) throw new Refuz(t.comun.erori, erori);

  const companie = /^[0-9a-f]{24}$/.test(text(f.companieId))
    ? await prisma.companie.findUnique({ where: { id: f.companieId } })
    : null;

  return {
    linii,
    zonaId: f.zonaId,
    firma: companie
      ? { companieId: companie.id, denumire: companie.denumire, idno: companie.idno, codTva: companie.codTva, adresaJuridica: companie.adresaJuridica }
      : null,
    nume: text(f.nume),
    telefon: telefon ?? "",
    email: text(f.email) || null,
    adresa: { localitate: text(f.localitate), strada: text(f.strada), detalii: text(f.detalii) || null },
    livrareData: data ?? new Date(),
    livrareInterval: text(f.interval),
    metodaPlata: f.plata as MetodaPlata,
    observatii: text(f.observatii) || null,
    cheieIdempotenta: text(f.cheie),
  };
}

/** Câmpul din formular lângă care apare fiecare refuz. */
const campRefuz: Partial<Record<EroareComanda["cod"], string>> = {
  email: "email",
  dataTrecuta: "data",
  dataPreaDeparte: "data",
  ziNelivrata: "data",
  interval: "interval",
  intervalTrecut: "interval",
  intervalPlin: "interval",
};

function mesajComanda(cod: EroareComanda["cod"], detalii: string) {
  const text =
    cod === "comandaMinima"
      ? formatLei(Number(detalii))
      : cod === "ziNelivrata"
        ? detalii.split(",").map((zi) => t.zona.zileScurte[Number(zi) - 1]).join(", ")
        : detalii;
  return t.comenzi.erori[cod].replace("{detalii}", () => text);
}

function refuzDin(eroare: unknown): never {
  if (!(eroare instanceof EroareComanda)) throw eroare;
  const mesaj = mesajComanda(eroare.cod, eroare.detalii);
  const camp = campRefuz[eroare.cod];
  throw new Refuz(mesaj, camp ? { [camp]: mesaj } : {});
}

/** Totalul calculat de server pentru ce este acum în formular. */
export async function previzualizare(formular: FormularComanda) {
  await cereRol(drept.vanzare);
  const date = await dinFormular(formular, false);
  const { calcul } = await previzualizeazaComanda(prisma, date).catch(refuzDin);
  return {
    linii: calcul.linii.map((l) => ({ nume: l.produs.nume, cantitate: l.cantitate, pretUnitar: l.pretUnitar, total: l.total, oferta: l.ofertaNume })),
    subtotal: calcul.subtotal,
    reducere: calcul.reducere,
    costLivrare: calcul.costLivrare,
    garantii: calcul.garantii,
    total: calcul.total,
  };
}

/** Comandă luată la telefon, introdusă de operator. */
export async function creeazaComandaPanou(formular: FormularComanda) {
  const utilizator = await cereRol(drept.vanzare);
  const date = await dinFormular(formular, true);
  if (!/^[A-Za-z0-9-]{16,64}$/.test(date.cheieIdempotenta)) throw new Refuz(t.comun.eroareGenerala);

  const comanda = await creeazaComanda(prisma, { ...date, deCatre: utilizator.id, esteTest: utilizator.esteTest }).catch(refuzDin);
  await prisma.jurnal.create({
    data: { utilizatorId: utilizator.id, actiune: "creare", model: "comenzi", documentId: comanda.id, detalii: { titlu: String(comanda.numar) } },
  });
  return { id: comanda.id, etichete: await eticheteStoc(comanda.linii.flatMap((l) => l.stocScazut.map((s) => s.produsId))) };
}

/** Paginile produselor al căror stoc s-a schimbat. */
async function eticheteStoc(ids: string[]) {
  const produse = await prisma.produs.findMany({ where: { id: { in: ids } }, select: { slug: true } });
  return ["produse", ...produse.map((p) => `produs:${p.slug}`)];
}

export async function schimbaStare(id: string, stare: string, nota: string) {
  const utilizator = await cereRol(drept.vanzare);
  const noua = stariComanda.find((s) => s === stare);
  if (!noua || !/^[0-9a-f]{24}$/.test(id)) throw new Refuz(t.comun.eroareGenerala);
  const { numar, produseAtinse } = await schimbaStareComanda(prisma, id, noua, { deCatre: utilizator.id, nota: nota.trim().slice(0, 500) }).catch(
    refuzDin,
  );
  await prisma.jurnal.create({
    data: { utilizatorId: utilizator.id, actiune: "stare", model: "comenzi", documentId: id, detalii: { titlu: `${numar}: ${t.comenzi.stari[noua]}` } },
  });
  return { etichete: produseAtinse.length ? await eticheteStoc(produseAtinse) : [] };
}

export async function schimbaPlata(id: string, stare: string) {
  const utilizator = await cereRol(drept.vanzare);
  const permise: StarePlata[] = ["NEPLATITA", "PLATITA", "RAMBURSATA"];
  const noua = permise.find((s) => s === stare);
  if (!noua || !/^[0-9a-f]{24}$/.test(id)) throw new Refuz(t.comun.eroareGenerala);
  const c = await prisma.comanda.update({ where: { id }, data: { starePlata: noua } });
  await prisma.jurnal.create({
    data: { utilizatorId: utilizator.id, actiune: "stare", model: "comenzi", documentId: id, detalii: { titlu: `${c.numar}: ${t.comenzi.stariPlata[noua]}` } },
  });
}
