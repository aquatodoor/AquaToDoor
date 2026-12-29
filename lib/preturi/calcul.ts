/**
 * Calculul unei comenzi: prețuri, reduceri, livrare, garanții. Funcții pure,
 * folosite numai pe server, cu datele citite din baza de date.
 *
 * Reducerile nu se adună: o bucată primește una singură, dintre prețul firmei,
 * reducerea la cantitate și ofertă. Pachetele și „cumperi X, primești Y” se
 * combină în varianta cea mai ieftină, în orice ordine ar veni ofertele. Toate
 * sumele sunt în bani.
 */

export type ProdusCalcul = {
  id: string;
  pret: number;
  garantie: number;
  reduceriCantitate: { deLa: number; procent: number }[];
};

export type OfertaCalcul = {
  id: string;
  nume: string;
  tip: "PROCENT" | "SUMA_FIXA" | "PRET_PACHET" | "CUMPERI_X_PRIMESTI_Y" | "LIVRARE_GRATUITA";
  valoare: number;
  cumperi: number | null;
  primesti: number | null;
  /** La pachetul cu preț fix, un produs repetat înseamnă mai multe bucăți. */
  produseIds: string[];
};

export type FirmaCalcul = {
  reducereProcent: number;
  preturiNegociate: { produsId: string; pret: number }[];
};

export type ZonaCalcul = { cost: number; pragGratuit: number | null };

export type LinieCalculata<P extends ProdusCalcul> = {
  produs: P;
  cantitate: number;
  pretLista: number;
  pretUnitar: number;
  total: number;
  garantieUnitara: number;
  ofertaId: string | null;
  ofertaNume: string | null;
};

const procentDin = (pret: number, procent: number) => Math.round((pret * (100 - procent)) / 100);

/** Prețul unei bucăți după cea mai bună reducere pe produs. */
function pretUnitar(produs: ProdusCalcul, cantitate: number, oferte: OfertaCalcul[], firma?: FirmaCalcul | null) {
  let pret = produs.pret;
  let oferta: OfertaCalcul | null = null;
  const incearca = (nou: number, de: OfertaCalcul | null) => {
    if (nou < pret) {
      pret = Math.max(0, nou);
      oferta = de;
    }
  };

  if (firma) {
    const negociat = firma.preturiNegociate.find((p) => p.produsId === produs.id);
    if (negociat) incearca(negociat.pret, null);
    else if (firma.reducereProcent > 0) incearca(procentDin(produs.pret, firma.reducereProcent), null);
  }
  const treapta = produs.reduceriCantitate
    .filter((r) => cantitate >= r.deLa)
    .reduce((max, r) => Math.max(max, r.procent), 0);
  if (treapta > 0) incearca(procentDin(produs.pret, treapta), null);

  for (const o of oferte) {
    if (!o.produseIds.includes(produs.id)) continue;
    if (o.tip === "PROCENT") incearca(procentDin(produs.pret, o.valoare), o);
    // o reducere cât prețul sau mai mare este o greșeală de date: nu dă produsul gratis
    if (o.tip === "SUMA_FIXA" && o.valoare < produs.pret) incearca(produs.pret - o.valoare, o);
  }
  return { pret, oferta: oferta as OfertaCalcul | null };
}

/** Bucăți cu preț de grup: un pachet ori o serie „cumperi X, primești Y”. */
type Grup = {
  oferta: OfertaCalcul;
  bucati: [produsId: string, cate: number][];
  /** Față de aceleași bucăți cu prețul lor de una. */
  economie: number;
};

/** Peste atâtea stări de încercat, o parte din cele mai avantajoase grupuri se iau din start. */
const MAXIM_STARI = 200_000;

const marime = (g: Grup) => g.bucati.reduce((s, [, n]) => s + n, 0);

/** Grupurile care nu au produse comune se rezolvă separat. */
function desparte(grupuri: Grup[]) {
  let parti: { ids: Set<string>; grupuri: Grup[] }[] = [];
  for (const grup of grupuri) {
    const ids = grup.bucati.map(([id]) => id);
    const legate = parti.filter((p) => ids.some((id) => p.ids.has(id)));
    parti = [
      ...parti.filter((p) => !legate.includes(p)),
      { ids: new Set([...ids, ...legate.flatMap((p) => [...p.ids])]), grupuri: [...legate.flatMap((p) => p.grupuri), grup] },
    ];
  }
  return parti.map((p) => p.grupuri);
}

/** De câte ori intră fiecare grup ca economia totală să fie cea mai mare. */
function alegeGrupuri(grupuri: Grup[], cantitati: Map<string, number>) {
  const ids = [...new Set(grupuri.flatMap((g) => g.bucati.map(([id]) => id)))];
  const ramas = ids.map((id) => cantitati.get(id)!);
  const nevoi = grupuri.map((g) => g.bucati.map(([id, n]) => [ids.indexOf(id), n] as const));
  const alese = grupuri.map(() => 0);
  const incape = (k: number) => Math.min(...nevoi[k].map(([i, n]) => Math.floor(ramas[i] / n)));
  const ia = (k: number, ori: number) => {
    for (const [i, n] of nevoi[k]) ramas[i] -= n * ori;
  };
  const stari = () =>
    Math.min(
      ramas.reduce((p, q) => p * (q + 1), 1),
      grupuri.reduce((p, _, k) => p * (incape(k) + 1), 1),
    );
  // numai la comenzi uriașe cu mai multe produse legate: căutarea ar ține prea mult
  while (stari() > MAXIM_STARI) {
    const k = grupuri.findIndex((_, i) => incape(i) > 0);
    const ori = Math.ceil(incape(k) / 2);
    alese[k] += ori;
    ia(k, ori);
  }

  const stiute = new Map<string, { economie: number; grup: number }>();
  const cauta = (): number => {
    const cheie = ramas.join();
    const stiut = stiute.get(cheie);
    if (stiut) return stiut.economie;
    const cel = { economie: 0, grup: -1 };
    grupuri.forEach((g, k) => {
      if (incape(k) < 1) return;
      ia(k, 1);
      const economie = g.economie + cauta();
      ia(k, -1);
      if (economie > cel.economie) Object.assign(cel, { economie, grup: k });
    });
    stiute.set(cheie, cel);
    return cel.economie;
  };
  cauta();
  for (let k = stiute.get(ramas.join())!.grup; k >= 0; k = stiute.get(ramas.join())!.grup) {
    alese[k]++;
    ia(k, 1);
  }
  return alese;
}

export function calculeazaCos<P extends ProdusCalcul>({
  linii: cerute,
  produse,
  oferte = [],
  firma,
  zona,
}: {
  linii: { produsId: string; cantitate: number }[];
  produse: Map<string, P>;
  oferte?: OfertaCalcul[];
  firma?: FirmaCalcul | null;
  zona?: ZonaCalcul | null;
}) {
  // același produs pe două rânduri se adună, altfel pragurile de cantitate s-ar rata
  const cantitati = new Map<string, number>();
  for (const { produsId, cantitate } of cerute) {
    if (!Number.isInteger(cantitate) || cantitate < 1) throw new Error("Cantitate invalidă");
    cantitati.set(produsId, (cantitati.get(produsId) ?? 0) + cantitate);
  }

  const linii: LinieCalculata<P>[] = [...cantitati].map(([id, cantitate]) => {
    const produs = produse.get(id);
    if (!produs) throw new Error("Produs necunoscut");
    const { pret, oferta } = pretUnitar(produs, cantitate, oferte, firma);
    return {
      produs,
      cantitate,
      pretLista: produs.pret,
      pretUnitar: pret,
      total: pret * cantitate,
      garantieUnitara: produs.garantie,
      ofertaId: oferta?.id ?? null,
      ofertaNume: oferta?.nume ?? null,
    };
  });
  const dupaProdus = new Map(linii.map((l) => [l.produs.id, l]));

  const grupuri: Grup[] = [];
  const propune = (oferta: OfertaCalcul, bucati: Grup["bucati"], pret: number) => {
    if (!bucati.length || bucati.some(([id, n]) => (dupaProdus.get(id)?.cantitate ?? 0) < n)) return;
    const economie = bucati.reduce((s, [id, n]) => s + dupaProdus.get(id)!.pretUnitar * n, 0) - pret;
    if (economie > 0) grupuri.push({ oferta, bucati, economie });
  };
  for (const oferta of oferte) {
    if (oferta.tip === "PRET_PACHET") {
      const nevoie = new Map<string, number>();
      for (const id of oferta.produseIds) nevoie.set(id, (nevoie.get(id) ?? 0) + 1);
      propune(oferta, [...nevoie], oferta.valoare);
    }
    if (oferta.tip === "CUMPERI_X_PRIMESTI_Y" && oferta.cumperi && oferta.primesti) {
      for (const id of new Set(oferta.produseIds)) {
        const linie = dupaProdus.get(id);
        if (linie) propune(oferta, [[id, oferta.cumperi + oferta.primesti]], oferta.cumperi * linie.pretLista);
      }
    }
  }
  // ordine proprie, nu a bazei de date: la egalitate, aceleași nume pe rânduri în coș și în comandă
  grupuri.sort(
    (a, b) => b.economie / marime(b) - a.economie / marime(a) || b.economie - a.economie || a.oferta.id.localeCompare(b.oferta.id),
  );

  let reducere = 0;
  const marcate = new Set<string>();
  const cantitatiLinii = new Map(linii.map((l) => [l.produs.id, l.cantitate]));
  for (const parte of desparte(grupuri)) {
    // în parte grupurile pot fi amestecate de unire: se păstrează ordinea de mai sus
    parte.sort((a, b) => grupuri.indexOf(a) - grupuri.indexOf(b));
    const ori = alegeGrupuri(parte, cantitatiLinii);
    parte.forEach((grup, k) => {
      if (!ori[k]) return;
      reducere += grup.economie * ori[k];
      for (const [id] of grup.bucati) {
        if (marcate.has(id)) continue;
        marcate.add(id);
        Object.assign(dupaProdus.get(id)!, { ofertaId: grup.oferta.id, ofertaNume: grup.oferta.nume });
      }
    });
  }

  const subtotal = linii.reduce((s, l) => s + l.total, 0);
  const garantii = linii.reduce((s, l) => s + l.garantieUnitara * l.cantitate, 0);
  const ofertaLivrare = oferte.find(
    (o) => o.tip === "LIVRARE_GRATUITA" && o.produseIds.some((id) => dupaProdus.has(id)),
  );
  const livrareGratuita =
    Boolean(ofertaLivrare) || (zona?.pragGratuit != null && subtotal - reducere >= zona.pragGratuit);
  const costLivrare = !zona || livrareGratuita ? 0 : zona.cost;

  return {
    linii,
    subtotal,
    reducere,
    costLivrare,
    garantii,
    total: subtotal - reducere + costLivrare + garantii,
    livrareGratuita,
  };
}
