/**
 * Cele două ieșiri ale temei (docs/arhitectura.md, secțiunea 8):
 * - `variabileCss()`: variabile cu `color-mix()`, pentru CSS, Tailwind și SVG;
 * - `hex()`: aceeași formulă calculată aici, pentru 3D, imagini, email,
 *   manifest și `theme-color`, unde variabilele CSS nu există.
 *
 * teste/culori.spec.ts verifică în browser că cele două dau aceeași culoare.
 * Fișierul este citit și de scripturile rulate direct cu Node.
 */
import { nuante, type Nuanta, type NumeCuloare } from "../config/nuante.ts";
import { theme } from "../config/theme.ts";

type Triplet = [number, number, number];
/** Coordonate OKLab și opacitate. */
type Punct = { lab: Triplet; alfa: number };

const baze = theme as Record<string, string>;
const retete = new Map<string, Nuanta>(nuante.map((nuanta) => [nuanta.nume, nuanta]));

export const numeCulori = [...Object.keys(theme), ...retete.keys()] as NumeCuloare[];

/** Numele variabilei CSS în care stă o culoare. */
export const variabila = (nume: NumeCuloare) => `--tema-${nume}`;

function valoareCss(culoare: string): string {
  return culoare in baze ? `var(--tema-${culoare})` : culoare;
}

/** Declarația CSS a unei culori: valoarea de bază sau amestecul din care provine. */
export function css(nume: NumeCuloare): string {
  if (nume in baze) return baze[nume];
  const { din, cu, procent } = retete.get(nume)!;
  return `color-mix(in oklab, ${valoareCss(din)} ${procent}%, ${valoareCss(cu)})`;
}

export function variabileCss(): string {
  return `:root{${numeCulori.map((nume) => `${variabila(nume)}:${css(nume)}`).join(";")}}`;
}

// --- conversia sRGB <-> OKLab (Björn Ottosson) ---

const liniar = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const comprimat = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

function canale(valoare: string): Triplet {
  if (!/^#[0-9a-f]{6}$/i.test(valoare)) {
    throw new Error(`Culoare de bază invalidă: "${valoare}". Forma cerută: # și 6 cifre.`);
  }
  return [1, 3, 5].map((i) => parseInt(valoare.slice(i, i + 2), 16) / 255) as Triplet;
}

function dinHex(valoare: string): Triplet {
  const [r, g, b] = canale(valoare).map(liniar);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function inHex([L, A, B]: Triplet): string {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return `#${[
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707601015 * s,
  ]
    .map((c) => octet(comprimat(Math.min(1, Math.max(0, c)))))
    .join("")}`;
}

const octet = (parte: number) =>
  Math.round(parte * 255)
    .toString(16)
    .padStart(2, "0");

function punct(culoare: string): Punct {
  if (culoare in baze) return { lab: dinHex(baze[culoare]), alfa: 1 };
  throw new Error(`Culoare necunoscută într-o rețetă: "${culoare}"`);
}

/** Amestecul în OKLab, cu opacitate premultiplicată, ca în `color-mix()`. */
function amesteca(din: Punct, cu: Punct, pondere: number): Punct {
  const alfa = din.alfa * pondere + cu.alfa * (1 - pondere);
  const lab = din.lab.map(
    (v, i) => (v * din.alfa * pondere + cu.lab[i] * cu.alfa * (1 - pondere)) / (alfa || 1),
  ) as Triplet;
  return { lab, alfa };
}

/** `#rrggbb`, sau `#rrggbbaa` pentru nuanțele transparente. */
export function hex(nume: NumeCuloare): string {
  if (nume in baze) return baze[nume].toLowerCase();
  const { din, cu, procent } = retete.get(nume)!;
  const prima = punct(din);
  const aDoua = cu === "transparent" ? { lab: prima.lab, alfa: 0 } : punct(cu);
  const { lab, alfa } = amesteca(prima, aDoua, procent / 100);
  return alfa < 1 ? inHex(lab) + octet(alfa) : inHex(lab);
}

/** Toată paleta în hex, de exemplu pentru materialele 3D sau un email. */
export function culoriHex(): Record<NumeCuloare, string> {
  return Object.fromEntries(numeCulori.map((nume) => [nume, hex(nume)])) as Record<NumeCuloare, string>;
}

function luminanta(valoare: string): number {
  const [r, g, b] = canale(valoare).map(liniar);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Raportul de contrast WCAG 2.x între două culori opace. */
export function contrast(prima: NumeCuloare, aDoua: NumeCuloare): number {
  const [mica, mare] = [luminanta(hex(prima)), luminanta(hex(aDoua))].sort((a, b) => a - b);
  return (mare + 0.05) / (mica + 0.05);
}

/**
 * Se schimbă odată cu oricare dintre culorile de bază. Se pune în adresa
 * imaginilor generate, care altfel rămân în cache cu culorile vechi.
 */
export function amprentaTema(): string {
  return amprentaText(Object.values(theme).join("").toLowerCase());
}

/** Amprentă scurtă (FNV-1a), pentru adresele care trebuie să se schimbe odată cu conținutul. */
export function amprentaText(text: string): string {
  let suma = 0x811c9dc5;
  for (const caracter of text) suma = Math.imul(suma ^ caracter.charCodeAt(0), 0x01000193);
  return (suma >>> 0).toString(16).padStart(8, "0");
}
