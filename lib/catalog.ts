/**
 * Filtrele și sortarea listei de produse. Se aplică în pagină, cu CSS (`:has`),
 * fără parametri în adresă și fără cereri la server: o listă are o singură
 * adresă, oricum ar fi filtrată, și merge și fără JavaScript.
 */
export const sortari = ["recomandate", "ieftine", "scumpe", "litru"] as const;
export type Sortare = (typeof sortari)[number];

export type ProdusFiltrabil = {
  /** 0 la ce nu e apă (dozatoare, pompe, pahare): nu intră la filtrele despre apă. */
  volumMl: number;
  unitati: number;
  carbogazoasa: boolean;
  /** Are acum un preț mai mic decât cel fără ofertă. */
  redus: boolean;
  inStoc: boolean;
  /** Prețul de acum și prețul pe litru, în bani. */
  pret: number;
  peLitru: number;
};

/** Valoarea fiecărui filtru; "" = oricare. */
export type Alegere = { volum: string; pachet: string; tip: string; reducere: string; sortare: Sortare };
export const faraFiltre: Alegere = { volum: "", pachet: "", tip: "", reducere: "", sortare: "recomandate" };

export const filtre = ["volum", "pachet", "tip", "reducere"] as const;
export type Filtru = (typeof filtre)[number];

export const valoare: Record<Filtru, (p: ProdusFiltrabil) => string> = {
  volum: (p) => (p.volumMl ? String(p.volumMl) : ""),
  pachet: (p) => (p.volumMl ? String(p.unitati) : ""),
  tip: (p) => (!p.volumMl ? "" : p.carbogazoasa ? "carbogazoasa" : "plata"),
  reducere: (p) => (p.redus ? "da" : "nu"),
};

/** Numai filtrele care pot schimba lista: cele cu cel puțin două valori. */
export function valoriFiltre(produse: ProdusFiltrabil[]): { filtru: Filtru; valori: string[] }[] {
  return filtre.flatMap((filtru) => {
    const valori = [...new Set(produse.map(valoare[filtru]))].filter(Boolean).sort((a, b) => Number(a) - Number(b) || b.localeCompare(a));
    if (valori.length < 2) return [];
    // la reducere nu se cere „numai fără reducere”
    return [{ filtru, valori: filtru === "reducere" ? ["da"] : valori }];
  });
}

export const vizibil = (p: ProdusFiltrabil, alegere: Alegere) =>
  filtre.every((f) => !alegere[f] || valoare[f](p) === alegere[f]);

const chei: Record<Sortare, (p: ProdusFiltrabil) => number> = {
  recomandate: () => 0,
  ieftine: (p) => p.pret,
  scumpe: (p) => -p.pret,
  // fără preț pe litru: după toate cele care îl au
  litru: (p) => p.peLitru || Number.MAX_SAFE_INTEGER,
};

/** Locul fiecărui produs în fiecare ordine. Cele epuizate stau mereu la sfârșit. */
export function locuri(produse: ProdusFiltrabil[]): Record<Sortare, number>[] {
  const rezultat = produse.map(() => ({ recomandate: 0, ieftine: 0, scumpe: 0, litru: 0 }));
  for (const s of sortari) {
    produse
      .map((p, i) => ({ p, i }))
      .sort((a, b) => Number(b.p.inStoc) - Number(a.p.inStoc) || chei[s](a.p) - chei[s](b.p) || a.i - b.i)
      .forEach(({ i }, loc) => (rezultat[i][s] = loc));
  }
  return rezultat;
}

/**
 * Regulile care aplică alegerea din câmpuri. `radacina` este selectorul listei.
 * Valorile vin din numere și din liste închise, deci pot intra în CSS.
 */
export function reguliCss(radacina: string, produse: ProdusFiltrabil[]): string {
  const bifat = (f: string, v: string) => `:has(input[data-filtru="${f}"][value="${v}"]:checked)`;
  const facete = valoriFiltre(produse);
  const reguli = [
    `${radacina} [data-gol],${radacina} [data-sterge]{display:none}`,
    `${radacina}:has(input[data-filtru]:not([value=""]):checked) [data-sterge]{display:inline-flex}`,
    ...facete.flatMap(({ filtru, valori }) =>
      valori.map((v) => `${radacina}${bifat(filtru, v)} li[data-produs]:not([data-${filtru}="${v}"]){display:none}`),
    ),
    ...sortari.map((s) => `${radacina}:has([data-sortare] option[value="${s}"]:checked) li[data-produs]{order:var(--loc-${s})}`),
  ];
  // combinațiile fără niciun produs arată mesajul
  let combinatii: Alegere[] = [faraFiltre];
  for (const { filtru, valori } of facete) {
    combinatii = combinatii.flatMap((c) => ["", ...valori].map((v) => ({ ...c, [filtru]: v })));
  }
  for (const c of combinatii) {
    if (produse.some((p) => vizibil(p, c))) continue;
    const conditii = filtre.filter((f) => c[f]).map((f) => bifat(f, c[f])).join("");
    reguli.push(`${radacina}${conditii} [data-gol]{display:block}`);
  }
  return reguli.join("\n");
}
