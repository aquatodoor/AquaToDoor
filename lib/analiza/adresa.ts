/**
 * Ce poate pleca dintr-o adresă spre analiză și spre comandă. Fără date
 * personale: din parametri rămân numai cei de campanie, iar restul dispare
 * (cheia comenzii din confirmare, textul căutat). Fișier pur, folosit și pe server.
 */
export type Atribuire = { sursa: string | null; mediu: string | null; campanie: string | null };

const PASTRATE = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "gclid"];
/**
 * Un email sau un număr de telefon moldovenesc strecurat într-un parametru, și
 * fără prefix: mobil (6 sau 7) ori fix din Chișinău (22), 8 cifre care nu țin
 * de un cuvânt mai lung. O dată scrisă 20261231 nu se potrivește.
 */
const PERSONAL = /@|(\+?373|(?<!\d)0)([\s().-]?\d){8}(?!\d)|(?<![A-Za-z0-9])([67]\d|22)([\s().-]?\d){6}(?![A-Za-z0-9])/;

/** Codat de două ori, un „@” ajunge aici ca „%40”. */
function decodat(text: string) {
  let rezultat = text;
  for (let i = 0; i < 3 && /%[0-9A-Fa-f]{2}/.test(rezultat); i++) {
    rezultat = rezultat.replace(/(%[0-9A-Fa-f]{2})+/g, (bucata) => {
      try {
        return decodeURIComponent(bucata);
      } catch {
        return bucata;
      }
    });
    if (rezultat === text) break;
  }
  return rezultat;
}

export function valoareCurata(valoare: string | null | undefined) {
  const text = valoare?.trim().slice(0, 100);
  return text && !PERSONAL.test(decodat(text)) ? text : null;
}

export function curataAdresa(adresa: string) {
  try {
    const u = new URL(adresa);
    const ramase = new URLSearchParams();
    for (const nume of PASTRATE) {
      const v = valoareCurata(u.searchParams.get(nume));
      if (v) ramase.set(nume, v);
    }
    const q = ramase.toString();
    return `${u.origin}${u.pathname}${q ? `?${q}` : ""}`;
  } catch {
    return "";
  }
}

export function atribuireDin(cautare: string): Atribuire | null {
  const p = new URLSearchParams(cautare);
  const a = {
    sursa: valoareCurata(p.get("utm_source")),
    mediu: valoareCurata(p.get("utm_medium")),
    campanie: valoareCurata(p.get("utm_campaign")),
  };
  return a.sursa || a.mediu || a.campanie ? a : null;
}
