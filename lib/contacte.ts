/**
 * Datele firmei pregătite pentru afișare, aceleași în antet, subsol și meniul de
 * pe telefon. O valoare necompletată (config/site.ts) lipsește cu totul:
 * vizitatorul nu vede niciodată „[DE COMPLETAT]”. `check:launch` le cere în
 * continuare.
 */
import { DE_COMPLETAT, site } from "@/config/site";

export const completat = (valoare: string) => (valoare && valoare !== DE_COMPLETAT ? valoare : undefined);

const legatura = (valoare: string) => {
  const adresa = completat(valoare);
  // numai adrese care se pot deschide; un număr sau un nume de cont nu e un link
  return adresa && /^(https:\/\/|viber:|tg:)/.test(adresa) ? adresa : undefined;
};

/** "47.01, 28.83" -> numere; orice altceva lipsește, ca harta să nu arate alt loc. */
export function punct(valoare: string) {
  const [, lat, lon] = valoare.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/) ?? [];
  return lat && Math.abs(Number(lat)) <= 90 && Math.abs(Number(lon)) <= 180 ? { lat: Number(lat), lon: Number(lon) } : undefined;
}

export function contacte(s: typeof site = site) {
  const telefon = completat(s.contact.telefon);
  return {
    telefon: telefon ? { text: telefon, href: `tel:${telefon.replace(/[^+\d]/g, "")}` } : undefined,
    email: completat(s.contact.email),
    program: completat(s.contact.program),
    adresaPunctLucru: completat(s.contact.adresaPunctLucru),
    coordonate: punct(s.contact.coordonate),
    retele: Object.entries({
      Facebook: s.retele.facebook,
      Instagram: s.retele.instagram,
      Viber: s.retele.viber,
      Telegram: s.retele.telegram,
      WhatsApp: s.retele.whatsapp,
    }).flatMap(([nume, valoare]) => {
      const href = legatura(valoare);
      return href ? [{ nume, href }] : [];
    }),
    juridic: {
      denumire: completat(s.juridic.denumire),
      idno: completat(s.juridic.idno),
      codTva: completat(s.juridic.codTva),
      adresa: completat(s.juridic.adresa),
    },
  };
}
