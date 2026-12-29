import "server-only";
/**
 * Coșul socotit pe server: browserul trimite numai ce și cât, iar prețurile,
 * ofertele, stocul și livrarea se citesc de aici, cu aceeași funcție ca la
 * comandă. Fără cache: stocul și prețul sunt cele de acum.
 */
import type { Produs, ZonaLivrare } from "@prisma/client";
import { zonaPentru } from "@/lib/comenzi/reguli";
import { MAXIM_BUCATI, type LinieCerere } from "@/lib/cos/reguli";
import { calculeazaCos, type OfertaCalcul } from "@/lib/preturi/calcul";
import { alegePrag } from "@/lib/preturi/prag";
import { prisma } from "./client";
import { calculeazaDisponibilitate } from "./stoc";
import { filtruOferteActive, limiteazaLaStoc } from "./tranzactii";
import { ru } from "@/dictionare/ru";
import { ofertaInLimba, produsInLimba, zonaInLimba, type Limba } from "./traducere";

/** Zonele active, cea implicită prima: ordinea în care se caută o localitate. */
export const zoneActive = () =>
  prisma.zonaLivrare.findMany({ where: { activa: true }, orderBy: [{ implicita: "desc" }, { ordine: "asc" }, { nume: "asc" }] });

const imagine = (p: Produs) => (p.imagini[0] ? { cheie: p.imagini[0].cheie, latime: p.imagini[0].latime, inaltime: p.imagini[0].inaltime } : null);

/** Stocul produselor și al componentelor pachetelor, și ale celor nepublicate. */
async function stocuri(produse: Produs[]) {
  const stoc = new Map(produse.map((p) => [p.id, p.stoc]));
  const lipsa = [...new Set(produse.flatMap((p) => p.componente.map((c) => c.produsId)))].filter((id) => !stoc.has(id));
  if (lipsa.length) {
    for (const c of await prisma.produs.findMany({ where: { id: { in: lipsa } }, select: { id: true, stoc: true } })) stoc.set(c.id, c.stoc);
  }
  return stoc;
}

/**
 * Un singur produs de propus lângă coș: cele legate în panou de ce e deja ales,
 * apoi (dacă mai e până la livrarea gratuită) cel care acoperă diferența cu cei
 * mai puțini bani, apoi cele populare.
 */
async function recomanda(vandute: Produs[], alese: Produs[], oferte: OfertaCalcul[], diferenta: number) {
  if (!alese.length) return null;
  const inCos = new Set(alese.map((p) => p.id));
  const libere = (await calculeazaDisponibilitate(vandute.filter((p) => !inCos.has(p.id)))).filter((p) => p.inStoc);
  const cuPret = libere.map((p) => {
    const { subtotal, reducere } = calculeazaCos({ linii: [{ produsId: p.id, cantitate: 1 }], produse: new Map([[p.id, p]]), oferte });
    return { p, pret: subtotal - reducere };
  });
  const legate = alese.flatMap((p) => p.asociateIds);
  const cel =
    legate.map((id) => cuPret.find((c) => c.p.id === id)).find(Boolean) ??
    (diferenta > 0 ? cuPret.filter((c) => c.pret >= diferenta).sort((a, b) => a.pret - b.pret)[0] : undefined) ??
    cuPret.find((c) => c.p.popular) ??
    cuPret.find((c) => alese.some((a) => a.categorieId === c.p.categorieId)) ??
    cuPret[0];
  return cel
    ? { slug: cel.p.slug, nume: cel.p.nume, pret: cel.pret, volumMl: cel.p.volumMl, unitati: cel.p.unitati, imagine: imagine(cel.p) }
    : null;
}

/** `localitate` alege zona, deci costul livrării; fără ea se arată numai pragul comun. */
/** În coș, un produs netradus rămâne cu numele românesc: scos, clientul l-ar pierde. */
export async function socotesteCos(cerute: LinieCerere[], localitate?: string, limba: Limba = "ro") {
  // același produs de mai multe ori: se adună, apoi se taie la limită
  const dorite = new Map<string, number>();
  for (const { slug, cantitate } of cerute) dorite.set(slug, Math.min(MAXIM_BUCATI, (dorite.get(slug) ?? 0) + cantitate));

  const [inRomana, zoneBaza] = await Promise.all([
    prisma.produs.findMany({ where: { publicat: true, pret: { gt: 0 } }, orderBy: [{ ordine: "asc" }, { nume: "asc" }] }),
    dorite.size ? zoneActive() : Promise.resolve([] as ZonaLivrare[]),
  ]);
  const vandute = inRomana.map((p) => produsInLimba(p, limba) ?? p);
  const zone = zoneBaza.map((z) => zonaInLimba(z, limba, ru.livrare.zone.termenTelefon));
  const dupaSlug = new Map(vandute.map((p) => [p.slug, p]));
  const gasite = [...dorite].flatMap(([slug, cantitate]) => {
    const produs = dupaSlug.get(slug);
    return produs ? [{ produs, cantitate }] : [];
  });
  const stoc = await stocuri(gasite.map((l) => l.produs));
  const limitate = limiteazaLaStoc(gasite, stoc);
  const deCumparat = limitate.filter((l) => l.cantitate > 0);
  const oferte = deCumparat.length
    ? ((await prisma.oferta.findMany({ where: filtruOferteActive(new Date()) })).map((o) =>
        limba === "ro" ? o : (ofertaInLimba(o, limba) ?? { ...o, nume: ru.componente.oferta.fel }),
      ) as OfertaCalcul[])
    : [];
  const zona = localitate ? (zonaPentru(zone, localitate) ?? null) : null;
  const calcul = calculeazaCos({
    linii: deCumparat.map((l) => ({ produsId: l.produs.id, cantitate: l.cantitate })),
    produse: new Map(deCumparat.map((l) => [l.produs.id, l.produs])),
    oferte,
    zona,
  });

  const produse = calcul.subtotal - calcul.reducere;
  const prag = zona
    ? zona.pragGratuit === null
      ? null
      : { suma: zona.pragGratuit, zona: zona.nume }
    : alegePrag(zone);
  const livrareGratuita = deCumparat.length > 0 && calcul.livrareGratuita;

  return {
    linii: calcul.linii.map((l) => ({
      slug: l.produs.slug,
      nume: l.produs.nume,
      cantitate: l.cantitate,
      pretUnitar: l.pretUnitar,
      pretLista: l.pretLista,
      total: l.total,
      oferta: l.ofertaNume,
      volumMl: l.produs.volumMl,
      unitati: l.produs.unitati,
      esteTest: l.produs.esteTest,
      imagine: imagine(l.produs),
    })),
    /** Numele produselor din care stocul nu ajunge pentru cât s-a cerut. */
    limitate: limitate.filter((l) => l.cantitate < dorite.get(l.produs.slug)!).map((l) => l.produs.nume),
    /** Ceva din coș nu se mai vinde deloc. */
    scoase: deCumparat.length < dorite.size,
    subtotal: calcul.subtotal,
    reducere: calcul.reducere,
    /** Produsele cu reducerile scăzute. */
    produse,
    garantii: calcul.garantii,
    /** Cât se plătește fără livrare: produsele și garanția ambalajului. */
    total: produse + calcul.garantii,
    /** `null` cât timp nu se știe localitatea. */
    livrare: zona ? calcul.costLivrare : null,
    totalCuLivrare: calcul.total,
    livrareGratuita,
    prag: prag && { suma: prag.suma, zona: prag.zona },
    comandaMinima: zona?.comandaMinima ?? 0,
    zona: zona?.nume ?? null,
    litri: calcul.linii.reduce((s, l) => s + (l.produs.volumMl * l.produs.unitati * l.cantitate) / 1000, 0),
    recomandare: await recomanda(
      vandute,
      deCumparat.map((l) => l.produs),
      oferte,
      prag && !livrareGratuita ? prag.suma - produse : 0,
    ),
  };
}

export type CosSocotit = Awaited<ReturnType<typeof socotesteCos>>;
