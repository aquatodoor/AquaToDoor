/**
 * Contrast WCAG AA. Rulează în `npm run lint`.
 *
 * 1. Fiecare pereche din config/perechi.ts trebuie să atingă pragul ei.
 * 2. Culorile folosite în componente trebuie să fie printre perechi, ca una nouă
 *    să nu ajungă pe ecran neverificată: clasele `text-*` și `bg-*`, scrierile
 *    `text-(--tema-*)` și `[var(--…)]`, apoi `color` și `background` din CSS și
 *    din `style`.
 * 3. O culoare permisă numai la text mare cere o clasă de mărime mare.
 * 4. Pe un element grafic (SVG sau <Iconita>) pragul este 3:1, deci este
 *    acceptată orice culoare care are o pereche, fără cerința de mărime. Un SVG
 *    cu <text> înăuntru este judecat ca text.
 *
 * Nu vede o culoare aleasă la rulare, de exemplu `var(${nume})`.
 *
 * teste/culori.spec.ts măsoară în plus textul randat de browser.
 *
 *   node scripts/check-contrast.mts [dosar cu componente]
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { exceptate, fundaluriDecorative, perechiCulori, praguri } from "../config/perechi.ts";
import { contrast, hex, numeCulori } from "../lib/culoare.ts";

const probleme: string[] = [];

for (const { text, fundal, rol } of perechiCulori) {
  const raport = contrast(text, fundal);
  if (raport < praguri[rol]) {
    probleme.push(
      `${text} (${hex(text)}) pe ${fundal} (${hex(fundal)}): ${raport.toFixed(2)}:1, minim ${praguri[rol]}:1`,
    );
  }
}

const perechiText = perechiCulori.filter((p) => p.rol !== "grafic");
const culoriText = new Set<string>(perechiText.map((p) => p.text));
/** Restul culorilor de text sunt permise numai la text mare. */
const culoriTextMic = new Set<string>(perechiCulori.filter((p) => p.rol === "text").map((p) => p.text));
const fundaluri = new Set<string>([...perechiText.map((p) => p.fundal), ...fundaluriDecorative]);
/** Toate perechile ating cel puțin 3:1, pragul unui element grafic. */
const culoriGrafice = new Set<string>(perechiCulori.map((p) => p.text));
const nume = new Set<string>(numeCulori);
const scutite = new Set<string>(exceptate);

/**
 * Text mare după WCAG: de la 24px, sau de la 20px îngroșat. Mărimea trebuie să
 * fie pe același element și să nu coboare în nicio variantă (`sm:`, `md:`).
 */
function esteTextMare(cuvinte: string[]): boolean {
  const marimi = cuvinte.filter((c) => /(?:^|:)text-(?:xs|sm|base|lg|xl|\d+xl|\[[\d.].*\])$/.test(c));
  const ingrosat = cuvinte.some((c) => /^font-(?:bold|extrabold|black)$/.test(c));
  const mare = (c: string) => /text-(?:[2-9]xl)$/.test(c) || (/text-xl$/.test(c) && ingrosat);
  return marimi.every(mare) && marimi.some((c) => !c.includes(":"));
}

/** `text-(--tema-x)` și `text-[var(--color-x)]` sunt aceeași culoare ca `text-x`. */
const caClasa = (sir: string) =>
  sir.replace(
    /(text|bg)-(?:\((?:color:)?--(?:tema|color)-([a-z-]+)\)|\[(?:color:)?var\(--(?:tema|color)-([a-z-]+)\)\])/g,
    (_, tip, scurt, lung) => `${tip}-${scurt ?? lung}`,
  );

/** `color: var(--tema-x)` în CSS sau într-un obiect `style`. */
const declaratie = (proprietate: string) =>
  new RegExp(`(?<![\\w-])(?:${proprietate})["']?\\s*:\\s*["'\`]?\\s*var\\(--(?:tema|color)-([a-z-]+)`, "g");
const declaratieText = declaratie("color");
const declaratieFundal = declaratie("background(?:-color|Color)?");

function clase(dosar: string): string[] {
  return readdirSync(dosar, { withFileTypes: true, recursive: true })
    .filter((f) => f.isFile() && /\.(?:tsx?|css)$/.test(f.name))
    .map((f) => join(f.parentPath, f.name));
}

const elementeGrafice = new Set([
  "svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "use", "Iconita",
]);

/**
 * Porțiunile din fișier care sunt `className` sau `style` ale unui element
 * grafic. Se citește arborele JSX, nu textul, ca să nu se ghicească eticheta.
 */
function intervaleGrafice(cale: string, continut: string): [number, number][] {
  if (!cale.endsWith(".tsx")) return [];
  const sursa = ts.createSourceFile(cale, continut, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const intervale: [number, number][] = [];

  /** `<text>` moștenește culoarea, deci SVG-ul care îl conține nu e doar grafic. */
  const areText = (nod: ts.Node): boolean =>
    ((ts.isJsxOpeningElement(nod) || ts.isJsxSelfClosingElement(nod)) &&
      ["text", "tspan", "foreignObject"].includes(nod.tagName.getText(sursa))) ||
    Boolean(ts.forEachChild(nod, (copil) => areText(copil) || undefined));

  const viziteaza = (nod: ts.Node) => {
    if (ts.isJsxOpeningElement(nod) || ts.isJsxSelfClosingElement(nod)) {
      const intreg = ts.isJsxOpeningElement(nod) ? nod.parent : nod;
      if (elementeGrafice.has(nod.tagName.getText(sursa)) && !areText(intreg)) {
        for (const atribut of nod.attributes.properties) {
          if (ts.isJsxAttribute(atribut) && ["className", "style"].includes(atribut.name.getText(sursa))) {
            intervale.push([atribut.getStart(sursa), atribut.getEnd()]);
          }
        }
      }
    }
    ts.forEachChild(nod, viziteaza);
  };
  viziteaza(sursa);
  return intervale;
}

const proiect = fileURLToPath(new URL("..", import.meta.url));
const dosare = process.argv[2] ? [process.argv[2]] : [join(proiect, "app"), join(proiect, "componente")];

for (const cale of dosare.flatMap(clase)) {
  const continut = readFileSync(cale, "utf8");
  const grafice = intervaleGrafice(cale, continut);
  const peGrafic = (pozitie: number) => grafice.some(([de, la]) => pozitie >= de && pozitie < la);

  for (const { 1: culoare, index } of continut.matchAll(declaratieText)) {
    const permise = peGrafic(index) ? culoriGrafice : culoriTextMic;
    if (nume.has(culoare) && !scutite.has(culoare) && !permise.has(culoare)) {
      probleme.push(`${cale}: color: ${culoare} nu este o culoare de text de orice mărime din config/perechi.ts`);
    }
  }
  for (const [, culoare] of continut.matchAll(declaratieFundal)) {
    if (nume.has(culoare) && !scutite.has(culoare) && !fundaluri.has(culoare)) {
      probleme.push(`${cale}: background: ${culoare} nu este un fundal din config/perechi.ts`);
    }
  }
  // text și fundal în aceeași regulă CSS sau în același obiect de stil
  for (const [bloc] of continut.matchAll(/\{[^{}]*\}/g)) {
    for (const [, text] of bloc.matchAll(declaratieText)) {
      for (const [, bg] of bloc.matchAll(declaratieFundal)) {
        if (!perechiText.some((p) => p.text === text && p.fundal === bg)) {
          probleme.push(`${cale}: perechea color ${text} pe background ${bg} nu este în config/perechi.ts`);
        }
      }
    }
  }

  // fiecare șir de clase în parte: fundalul și textul din el stau pe același element
  for (const { 2: sir, index } of continut.matchAll(/(["'`])((?:(?!\1)[^\n])*)\1/g)) {
    const grafic = peGrafic(index);
    const permisePereche = grafic ? perechiCulori : perechiText;
    const variante = new Map<string, { text?: string; bg?: string }>();
    const cuvinte = caClasa(sir).split(/\s+/);
    for (const cuvant of cuvinte) {
      const parti = cuvant.split(":");
      const potrivire = parti.pop()!.match(/^(text|bg)-([a-z-]+)(\/\d+)?!?$/);
      if (!potrivire || !nume.has(potrivire[2])) continue;
      const [, tip, culoare, opacitate] = potrivire;
      if (scutite.has(culoare)) continue;
      const variantă = parti.join(":");
      variante.set(variantă, { ...variante.get(variantă), [tip as "text" | "bg"]: culoare });

      if (opacitate) probleme.push(`${cale}: ${cuvant} are opacitate, contrastul nu poate fi verificat`);
      else if (tip === "text" && !(grafic ? culoriGrafice : culoriText).has(culoare)) {
        probleme.push(`${cale}: ${cuvant} nu este o culoare de text din config/perechi.ts`);
      } else if (tip === "text" && !grafic && !culoriTextMic.has(culoare) && !esteTextMare(cuvinte)) {
        probleme.push(`${cale}: ${cuvant} este permis numai la text mare (text-2xl sau text-xl font-bold)`);
      } else if (tip === "bg" && !fundaluri.has(culoare)) {
        probleme.push(`${cale}: ${cuvant} nu este un fundal din config/perechi.ts`);
      }
    }

    const baza = variante.get("") ?? {};
    for (const stare of variante.values()) {
      const text = stare.text ?? baza.text;
      const bg = stare.bg ?? baza.bg;
      if (text && bg && !permisePereche.some((p) => p.text === text && p.fundal === bg)) {
        probleme.push(`${cale}: perechea text-${text} pe bg-${bg} nu este în config/perechi.ts`);
      }
    }
  }
}

if (probleme.length) {
  console.error(`${probleme.length} probleme de contrast:`);
  for (const problema of probleme) console.error(`  - ${problema}`);
  process.exitCode = 1;
} else {
  console.log(`Contrast: ${perechiCulori.length} perechi trec WCAG AA.`);
}
