/**
 * Calculul unei comenzi: prețuri, reduceri, livrare, garanții. Funcții pure,
 * folosite numai pe server, cu datele citite din baza de date.
 *
 * Reducerile nu se adună: pe fiecare produs se aplică cea mai bună dintre
 * prețul firmei, reducerea la cantitate și ofertă. Toate sumele sunt în bani.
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

  let reducere = 0;
  const marcheaza = (linie: LinieCalculata<P>, oferta: OfertaCalcul) => {
    linie.ofertaId = oferta.id;
    linie.ofertaNume = oferta.nume;
  };
  /** Bucățile deja prinse într-un pachet: aceeași sticlă nu intră în două oferte. */
  const folosite = new Map<string, number>();

  for (const oferta of oferte) {
    if (oferta.tip === "PRET_PACHET") {
      const nevoie = new Map<string, number>();
      for (const id of oferta.produseIds) nevoie.set(id, (nevoie.get(id) ?? 0) + 1);
      if (!nevoie.size) continue;
      const pachete = Math.min(
        ...[...nevoie].map(([id, n]) => Math.floor(((dupaProdus.get(id)?.cantitate ?? 0) - (folosite.get(id) ?? 0)) / n)),
      );
      if (pachete < 1) continue;
      const separat = [...nevoie].reduce((suma, [id, n]) => suma + dupaProdus.get(id)!.pretUnitar * n, 0);
      const economie = (separat - oferta.valoare) * pachete;
      if (economie <= 0) continue;
      reducere += economie;
      for (const [id, n] of nevoie) {
        folosite.set(id, (folosite.get(id) ?? 0) + n * pachete);
        marcheaza(dupaProdus.get(id)!, oferta);
      }
    }

    if (oferta.tip === "CUMPERI_X_PRIMESTI_Y" && oferta.cumperi && oferta.primesti) {
      for (const id of new Set(oferta.produseIds)) {
        const linie = dupaProdus.get(id);
        if (!linie || folosite.has(id)) continue;
        const gratuite = Math.floor(linie.cantitate / (oferta.cumperi + oferta.primesti)) * oferta.primesti;
        const economie = gratuite * linie.pretLista;
        // numai dacă bate reducerea deja aplicată pe rând; atunci rândul revine la prețul întreg
        if (economie <= (linie.pretLista - linie.pretUnitar) * linie.cantitate) continue;
        linie.pretUnitar = linie.pretLista;
        linie.total = linie.pretLista * linie.cantitate;
        reducere += economie;
        folosite.set(id, linie.cantitate);
        marcheaza(linie, oferta);
      }
    }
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
