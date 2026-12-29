/**
 * Partea de Markdown de care are nevoie un articol: titluri `##` și `###`,
 * paragrafe, liste, tabele, citate, imagini și, în text, îngroșat, cursiv, cod
 * și legături. Nu produce HTML: pagina face elemente React din rezultat, deci
 * ce se scrie în panou nu poate introduce cod.
 */
import { faSlug } from "../slug.ts";

export type Fragment =
  | { tip: "text"; text: string }
  | { tip: "cod"; text: string }
  | { tip: "tare"; copii: Fragment[] }
  | { tip: "accent"; copii: Fragment[] }
  | { tip: "legatura"; href: string; copii: Fragment[] };

export type Bloc =
  | { tip: "titlu"; nivel: 2 | 3; id: string; continut: Fragment[]; text: string }
  | { tip: "paragraf"; continut: Fragment[] }
  | { tip: "citat"; continut: Fragment[] }
  | { tip: "lista"; ordonata: boolean; elemente: Fragment[][] }
  | { tip: "tabel"; cap: Fragment[][]; randuri: Fragment[][][] }
  | { tip: "imagine"; src: string; alt: string };

/** Numai adrese care nu pot porni un script: ale site-ului, ancore, http(s), email, telefon. */
export const adresaPermisa = (href: string) => /^(\/(?![/\\])|#|https?:\/\/|mailto:|tel:)/i.test(href);

const inText = /\*\*(.+?)\*\*|\*([^*\s](?:[^*]*[^*\s])?)\*|`([^`]+)`|\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/;

export function fragmente(text: string): Fragment[] {
  const rezultat: Fragment[] = [];
  let rest = text;
  for (let m = inText.exec(rest); m; m = inText.exec(rest)) {
    if (m.index) rezultat.push({ tip: "text", text: rest.slice(0, m.index) });
    const [tot, tare, accent, cod, nume, href] = m;
    if (tare !== undefined) rezultat.push({ tip: "tare", copii: fragmente(tare) });
    else if (accent !== undefined) rezultat.push({ tip: "accent", copii: fragmente(accent) });
    else if (cod !== undefined) rezultat.push({ tip: "cod", text: cod });
    else if (adresaPermisa(href)) rezultat.push({ tip: "legatura", href, copii: fragmente(nume) });
    else rezultat.push(...fragmente(nume));
    rest = rest.slice(m.index + tot.length);
  }
  if (rest) rezultat.push({ tip: "text", text: rest });
  return rezultat;
}

export const textSimplu = (f: Fragment[]): string =>
  f.map((x) => ("text" in x ? x.text : textSimplu(x.copii))).join("");

const celule = (rand: string) =>
  rand
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((c) => fragmente(c.trim()));

const TITLU = /^(#{1,6})\s+(.*)$/;
const ELEMENT = /^\s*(?:([-*])|\d+[.)])\s+(.*)$/;
// numai imagini ale site-ului: `//alt-domeniu` și `/\alt-domeniu` duc în altă parte
const IMAGINE = /^!\[([^\]]*)\]\((\/(?![/\\])[^)\s\\]+)\)$/;
const SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

/**
 * Titlul `#` de la început se sare (pagina are deja h1). Cu `faraSurse`, se
 * sare și secțiunea „Surse”: șablonul arată lista din câmpul ei.
 */
export function blocuri(markdown: string, { faraSurse = false } = {}): Bloc[] {
  const linii = markdown.replace(/\r\n?/g, "\n").split("\n");
  const rezultat: Bloc[] = [];
  const folosite = new Map<string, number>();
  let sarit = false;
  let i = 0;

  const incepeBloc = (n: number) =>
    TITLU.test(linii[n]) || ELEMENT.test(linii[n]) || linii[n].startsWith(">") || IMAGINE.test(linii[n].trim()) ||
    (linii[n].includes("|") && SEPARATOR.test(linii[n + 1] ?? ""));

  while (i < linii.length) {
    const linie = linii[i];
    const titlu = TITLU.exec(linie);
    if (titlu) {
      i++;
      const continut = fragmente(titlu[2].trim());
      const text = textSimplu(continut);
      if (titlu[1].length === 1 && !rezultat.length) continue;
      const nivel = titlu[1].length > 2 ? 3 : 2;
      if (nivel === 2) sarit = faraSurse && faSlug(text) === "surse";
      if (sarit) continue;
      const baza = faSlug(text) || "sectiune";
      const n = (folosite.get(baza) ?? 0) + 1;
      folosite.set(baza, n);
      rezultat.push({ tip: "titlu", nivel, id: n > 1 ? `${baza}-${n}` : baza, continut, text });
      continue;
    }
    if (!linie.trim() || sarit) {
      i++;
      continue;
    }
    const imagine = IMAGINE.exec(linie.trim());
    if (imagine) {
      rezultat.push({ tip: "imagine", alt: imagine[1], src: imagine[2] });
      i++;
    } else if (linie.includes("|") && SEPARATOR.test(linii[i + 1] ?? "")) {
      const cap = celule(linie);
      const randuri: Fragment[][][] = [];
      for (i += 2; i < linii.length && linii[i].includes("|"); i++) randuri.push(celule(linii[i]));
      rezultat.push({ tip: "tabel", cap, randuri });
    } else if (ELEMENT.test(linie)) {
      const ordonata = !ELEMENT.exec(linie)![1];
      const elemente: string[] = [];
      while (i < linii.length) {
        const element = ELEMENT.exec(linii[i]);
        if (element) elemente.push(element[2]);
        // rândul indentat continuă elementul de deasupra
        else if (/^\s+\S/.test(linii[i])) elemente[elemente.length - 1] += ` ${linii[i].trim()}`;
        else break;
        i++;
      }
      rezultat.push({ tip: "lista", ordonata, elemente: elemente.map(fragmente) });
    } else if (linie.startsWith(">")) {
      const randuri: string[] = [];
      while (i < linii.length && linii[i].startsWith(">")) randuri.push(linii[i++].replace(/^>\s?/, ""));
      rezultat.push({ tip: "citat", continut: fragmente(randuri.join(" ").trim()) });
    } else {
      const randuri = [linie.trim()];
      for (i++; i < linii.length && linii[i].trim() && !incepeBloc(i); i++) randuri.push(linii[i].trim());
      rezultat.push({ tip: "paragraf", continut: fragmente(randuri.join(" ")) });
    }
  }
  return rezultat;
}

/** O sursă scrisă „Titlu: https://…”; fără adresă rămâne numai textul. */
export function sursa(rand: string): { text: string; href: string | null } {
  const m = /^(.*?)[\s:,–-]*(https?:\/\/\S+)$/.exec(rand.trim());
  return m ? { text: m[1] || m[2], href: m[2] } : { text: rand.trim(), href: null };
}
