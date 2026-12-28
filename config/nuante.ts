/**
 * Nuanțele repetitive, derivate din culorile de bază (config/theme.ts) și
 * definite o singură dată. O rețetă înseamnă
 * `color-mix(in oklab, din procent%, cu)`.
 *
 * lib/culoare.ts le transformă în variabile CSS și în valori hex. Numele nou se
 * leagă și în app/globals.css; `npm run lint` verifică legătura.
 */
import type { theme } from "./theme";

export type CuloareBaza = keyof typeof theme;

export type Nuanta = {
  nume: string;
  din: CuloareBaza;
  cu: CuloareBaza | "transparent";
  /** Cât din `din` intră în amestec. */
  procent: number;
};

export const nuante = [
  // tente de fundal
  { nume: "fundal-adanc", din: "primary", cu: "fundal", procent: 6 },
  { nume: "fundal-succes", din: "succes", cu: "suprafata", procent: 9 },
  { nume: "fundal-avertizare", din: "accent", cu: "suprafata", procent: 18 },
  { nume: "fundal-eroare", din: "eroare", cu: "suprafata", procent: 7 },

  // text secundar și linii (cea de câmp are contrast 3:1)
  { nume: "ink-slab", din: "ink", cu: "suprafata", procent: 76 },
  { nume: "linie", din: "ink", cu: "suprafata", procent: 12 },
  { nume: "linie-camp", din: "ink", cu: "suprafata", procent: 56 },

  // stări ale butoanelor și legăturilor
  { nume: "primary-hover", din: "primary", cu: "adanc", procent: 52 },
  { nume: "accent-hover", din: "accent", cu: "suprafata", procent: 82 },
  { nume: "accent-apasat", din: "accent", cu: "ink", procent: 90 },
  { nume: "fundal-dezactivat", din: "ink", cu: "suprafata", procent: 9 },
  { nume: "ink-dezactivat", din: "ink", cu: "suprafata", procent: 68 },

  // apă și piatră (SVG, imagini Open Graph, 3D)
  { nume: "apa-lumina", din: "secondary", cu: "suprafata", procent: 46 },
  { nume: "apa", din: "secondary", cu: "primary", procent: 55 },
  { nume: "piatra-umbra", din: "piatra", cu: "ink", procent: 72 },
  { nume: "apa-pal", din: "secondary", cu: "suprafata", procent: 20 },
  { nume: "piatra-pal", din: "piatra", cu: "nisip", procent: 45 },

  // linii pe panourile de piatră și voalul din spatele sertarului
  { nume: "linie-piatra", din: "ink", cu: "nisip", procent: 17 },
  { nume: "voal", din: "ink", cu: "transparent", procent: 44 },

  // umbre
  { nume: "umbra", din: "ink", cu: "transparent", procent: 9 },
  { nume: "umbra-adanca", din: "ink", cu: "transparent", procent: 18 },
] as const satisfies readonly Nuanta[];

export type NumeCuloare = CuloareBaza | (typeof nuante)[number]["nume"];
