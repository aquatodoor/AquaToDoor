/**
 * Perechile text/fundal folosite de site. `npm run lint` verifică fiecare
 * pereche la WCAG AA și refuză o clasă `text-*` sau `bg-*` care nu e aici.
 * Pagina /design-system le arată cu raportul calculat.
 *
 * Culorile `secondary` și `accent` nu apar ca text: pe fundal deschis au sub
 * 3:1. Se folosesc ca fundal (cu text `ink`) sau decorativ.
 */
import type { NumeCuloare } from "./nuante";

/** Pragul WCAG AA: text normal, text mare, element grafic sau de control. */
export const praguri = { text: 4.5, mare: 3, grafic: 3 } as const;

export type Pereche = {
  text: NumeCuloare;
  fundal: NumeCuloare;
  rol: keyof typeof praguri;
};

const deschise: NumeCuloare[] = ["suprafata", "fundal", "fundal-adanc", "spuma", "nisip"];

function perechi(rol: Pereche["rol"], text: NumeCuloare, fundaluri: NumeCuloare[]): Pereche[] {
  return fundaluri.map((fundal) => ({ text, fundal, rol }));
}

export const perechiCulori: Pereche[] = [
  ...perechi("text", "ink", [
    ...deschise,
    "fundal-succes",
    "fundal-avertizare",
    "fundal-eroare",
    "secondary",
    "apa-lumina",
    "apa-pal",
    "piatra",
    "piatra-pal",
    "accent",
    "accent-hover",
    "accent-apasat",
  ]),
  ...perechi("text", "ink-slab", deschise),
  ...perechi("text", "primary", deschise),
  ...perechi("text", "primary-hover", deschise),
  ...perechi("text", "suprafata", ["primary", "primary-hover", "adanc", "ink", "succes", "eroare"]),
  ...perechi("text", "spuma", ["adanc", "ink"]),
  ...perechi("text", "apa-lumina", ["adanc", "ink"]),
  ...perechi("text", "succes", ["suprafata", "fundal", "fundal-succes", "nisip"]),
  ...perechi("text", "avertizare", ["suprafata", "fundal", "fundal-avertizare"]),
  ...perechi("text", "eroare", ["suprafata", "fundal", "fundal-eroare"]),
  // verdele de natură: numai titluri mari și pictograme
  ...perechi("mare", "nature", ["suprafata", "fundal"]),
  ...perechi("grafic", "primary", deschise), // inelul de focus
  ...perechi("grafic", "suprafata", ["adanc", "ink"]), // inelul de focus pe suprafețe închise
  ...perechi("grafic", "linie-camp", ["suprafata", "fundal"]),
];

/** Fundaluri pur decorative: nu poartă text. */
export const fundaluriDecorative: NumeCuloare[] = [
  "linie",
  "linie-piatra",
  "apa",
  "nature",
  "piatra-umbra",
  "voal",
];

/** Controalele dezactivate sunt exceptate de WCAG 1.4.3. */
export const exceptate: NumeCuloare[] = ["ink-dezactivat", "fundal-dezactivat"];
