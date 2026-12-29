/**
 * Culorile se scriu numai în config/theme.ts (cele ale siglei, în config/sigla.ts).
 * Rulează în `npm run lint`.
 *
 * Eșuează dacă găsește în alt loc:
 * - culori hex (și 0x cu 6 cifre) sau funcții de culoare, inclusiv în clasele
 *   Tailwind arbitrare, unde `_` ține loc de spațiu;
 * - nume de culori CSS: în clase arbitrare, în declarații CSS (și pe mai multe
 *   linii), în proprietăți și atribute de culoare, în gradienți sau ca șir care
 *   conține numai numele (de exemplu argumentul unei culori three.js);
 * - culori date lui three.js ca numere: constructorul Color, setHSL și setRGB;
 * - clase și variabile din paleta implicită Tailwind.
 *
 * Nu poate vedea o culoare lipită din bucăți sau ținută ca listă de numere.
 * Regula pentru șirul cu un singur nume nu se aplică în dictionare/, unde stau
 * textele în română.
 *
 *   node scripts/check-culori.mts [dosar]
 *
 * Fără argument verifică proiectul, inclusiv legătura nuanțelor din globals.css.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { nuante } from "../config/nuante.ts";
import { theme } from "../config/theme.ts";

const proiect = fileURLToPath(new URL("..", import.meta.url));
const radacina = process.argv[2] ?? proiect;

const dosareIgnorate = new Set([
  "node_modules", ".git", ".next", ".claude", ".date-locale", ".verificare",
  "docs", "out", "build", "coverage", "test-results", "playwright-report",
]);
const fisiereIgnorate = new Set(["config/theme.ts", "config/sigla.ts", "package-lock.json", "next-env.d.ts"]);
const extensii = /\.(?:[cm]?[jt]sx?|s?css|svg|json|html|webmanifest)$/;

/** Numele paletelor implicite, citite din versiunea instalată de Tailwind. */
const palete = [
  ...new Set(
    readFileSync(join(proiect, "node_modules/tailwindcss/theme.css"), "utf8")
      .matchAll(/--color-([a-z]+)-\d+:/g)
      .map((potrivire) => potrivire[1]),
  ),
].join("|");

/** Toate culorile cu nume din CSS. */
const numeCss = (
  "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet " +
  "brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue " +
  "darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange " +
  "darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise " +
  "darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia " +
  "gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo " +
  "ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
  "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue " +
  "lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon " +
  "mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue " +
  "mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin " +
  "navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen " +
  "paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red " +
  "rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue " +
  "slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white " +
  "whitesmoke yellow yellowgreen"
).split(" ");
const esteNume = new Set(numeCss);
const alternative = numeCss.join("|");

const utilitare =
  "bg|text|border(?:-[trblxyse])?|ring|ring-offset|outline|fill|stroke|from|via|to|decoration|" +
  "divide|placeholder|caret|accent|shadow|inset-shadow|inset-ring|drop-shadow|text-shadow";

/** Proprietăți, atribute și chei de stil al căror conținut e o culoare. */
const proprietati =
  "(?:--[\\w-]+|[\\w-]*[Cc]olor|(?:fill|stroke)Style|emissive|background(?:-image|Image)?|fill|stroke|" +
  "border(?:-?[A-Za-z]+)?|outline|(?:box|text)-?[Ss]hadow)";

const reguli: { tip: string; tipar: RegExp }[] = [
  // nu: ancore (href="#…"), referințe SVG (url(#…)) și entități HTML (&#…;)
  { tip: "culoare hex", tipar: /(?<![\w&])(?<!url\(["']?)(?<!href=\{?["'`])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])/gi },
  { tip: "culoare hex numerică", tipar: /(?<![\w.])0x[\da-f]{6}(?![\w])/gi },
  { tip: "funcție de culoare", tipar: /(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(|(?<![\w-])color\(\s*(?:srgb|display-p3|rec2020)/gi },
  { tip: "culoare numerică three.js", tipar: /\bnew\s+(?:THREE\.)?Color\(\s*[\d.]+\s*,|\.set(?:RGB|HSL)\(\s*[\d.]+\s*,/g },
  { tip: "nume de culoare", tipar: new RegExp(`(?<![\\w-])${proprietati}["']?\\s*[:=]\\s*[{"'\`]*(?:[^;"'\`{}\\n]*?[\\s,(])?(?:(?:${alternative})(?![\\w-])|(?:RED|BLACK|WHITE|Red|Black|White)(?![\\w-]))`, "g") },
  { tip: "clasă din paleta implicită Tailwind", tipar: new RegExp(`(?<![\\w-])(?:${utilitare})-(?:(?:${palete})-\\d{2,3}|white|black)(?![\\w-])`, "g") },
  { tip: "variabilă din paleta implicită Tailwind", tipar: new RegExp(`--color-(?:(?:${palete})-\\d{2,3}|white|black)(?![\\w-])`, "g") },
];

/** Numele de culori dintr-o valoare: fără adrese, texte între ghilimele și nume de variabile. */
function numeDinValoare(valoare: string): string[] {
  return valoare
    .replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, " ")
    .split(/[\s,():/%{}[\]!]+/)
    .filter((cuvant) => esteNume.has(cuvant.toLowerCase()));
}

/**
 * Valoarea arbitrară a unei clase Tailwind (`utilitar-[…]`) sau o proprietate
 * arbitrară (`[proprietate:valoare]`). Nu are spații: `_` le ține locul.
 */
const claseArbitrare = /(?:(?<=-)\[|(?<=[\s"'`:!]|^)\[(?=[a-z-]+:))((?:[^\s[\]]|\[[^\s[\]]*\])+)\]/g;

const linia = (text: string, pozitie: number) => text.slice(0, pozitie).split("\n").length;

/** Păstrează rândurile, ca numerele de linie să rămână corecte. */
const goleste = (fragment: string) => fragment.replace(/[^\n]/g, " ");

/** Conținutul parantezei care începe la `start` (după „(”). */
function paranteza(text: string, start: number): string {
  let adancime = 1;
  let i = start;
  for (; i < text.length && i < start + 2000; i++) {
    if (text[i] === "(") adancime++;
    else if (text[i] === ")" && --adancime === 0) break;
  }
  return text.slice(start, i);
}

function cauta(nume: string, continut: string): string[] {
  const gasite = new Set<string>();
  const adauga = (linie: number, tip: string, ce: string) => gasite.add(`${nume}:${linie}  ${tip}: ${ce}`);

  continut.split("\n").forEach((brut, i) => {
    // în clasele arbitrare `_` devine spațiu, altfel ar lipi culoarea de rest
    const linie = brut.replace(claseArbitrare, (clasa) => clasa.replaceAll("_", " "));
    for (const { tip, tipar } of reguli) {
      for (const [gasit] of linie.matchAll(tipar)) adauga(i + 1, tip, gasit);
    }
    for (const [clasa, valoare] of brut.matchAll(claseArbitrare)) {
      for (const culoare of numeDinValoare(valoare.replaceAll("_", " "))) {
        adauga(i + 1, "nume de culoare în clasă arbitrară", `${culoare} în ${clasa}`);
      }
    }
  });

  // gradienți și amestecuri, oriunde ar fi scrise, și pe mai multe linii
  for (const potrivire of continut.matchAll(/(?:gradient|color-mix|drop-shadow)\(/g)) {
    const inceput = potrivire.index + potrivire[0].length;
    for (const culoare of numeDinValoare(paranteza(continut, inceput))) {
      adauga(linia(continut, potrivire.index), "nume de culoare în gradient sau amestec", culoare);
    }
  }

  // un șir care conține numai numele: ramurile unui ternar, ctx.fillStyle, args-urile din fiber
  if (/\.[cm]?[jt]sx?$/.test(nume) && !nume.startsWith("dictionare/")) {
    for (const potrivire of continut.matchAll(/(["'`])[ \t]*([A-Za-z]+)[ \t]*\1/g)) {
      if (esteNume.has(potrivire[2].toLowerCase())) {
        adauga(linia(continut, potrivire.index), "nume de culoare în șir", potrivire[0]);
      }
    }
  }

  // declarații CSS, inclusiv cele întinse pe mai multe linii
  if (/\.s?css$/.test(nume)) {
    const css = continut.replace(/\/\*[\s\S]*?\*\/|url\([^)]*\)|"[^"\n]*"|'[^'\n]*'/g, goleste);
    const proprietateCss =
      /^(?:--.*|.*color|background.*|border.*|outline.*|fill|stroke|.*shadow|.*filter|mask.*|caret|column-rule.*|text-decoration.*|-webkit-text-stroke.*)$/;
    for (const potrivire of css.matchAll(/(?<![\w-])([-\w]+)\s*:([^;{}]*)/g)) {
      const [tot, proprietate, valoare] = potrivire;
      if (!proprietateCss.test(proprietate)) continue;
      const inceput = potrivire.index + tot.length - valoare.length;
      for (const cuvant of valoare.matchAll(/(?<![\w-])[A-Za-z]+(?![\w-])/g)) {
        if (esteNume.has(cuvant[0].toLowerCase())) {
          adauga(linia(css, inceput + cuvant.index), "nume de culoare în CSS", cuvant[0]);
        }
      }
    }
  }

  return [...gasite];
}

function* fisiere(dosar: string): Generator<string> {
  for (const intrare of readdirSync(dosar, { withFileTypes: true })) {
    const cale = join(dosar, intrare.name);
    if (intrare.isDirectory()) {
      if (!dosareIgnorate.has(intrare.name)) yield* fisiere(cale);
    } else if (extensii.test(intrare.name)) yield cale;
  }
}

const probleme: string[] = [];

for (const cale of fisiere(radacina)) {
  const nume = relative(radacina, cale).replaceAll("\\", "/");
  if (fisiereIgnorate.has(nume)) continue;
  probleme.push(...cauta(nume, readFileSync(cale, "utf8").replaceAll("\r\n", "\n")));
}

// Valorile temei sunt valide, iar fiecare culoare și nuanță este legată de Tailwind.
if (!process.argv[2]) {
  for (const [cheie, valoare] of Object.entries(theme)) {
    if (!/^#[\da-f]{6}$/i.test(valoare)) probleme.push(`config/theme.ts: ${cheie} trebuie să fie # și 6 cifre`);
  }

  const css = readFileSync(join(radacina, "app/globals.css"), "utf8");
  const legate = [...css.matchAll(/--color-([a-z-]+):\s*var\(--tema-([a-z-]+)\)/g)];
  const nume = [...Object.keys(theme), ...nuante.map((n) => n.nume)];
  for (const culoare of nume) {
    if (!legate.some(([, de, la]) => de === culoare && la === culoare)) {
      probleme.push(`app/globals.css: lipsește --color-${culoare}: var(--tema-${culoare})`);
    }
  }
  for (const [, de] of legate) {
    if (!nume.includes(de)) probleme.push(`app/globals.css: --color-${de} nu există în config/nuante.ts`);
  }
}

if (probleme.length) {
  console.error(`${probleme.length} probleme de culoare. Culorile se definesc în config/theme.ts și config/nuante.ts.`);
  for (const problema of probleme) console.error(`  - ${problema}`);
  process.exitCode = 1;
} else {
  console.log("Culori: nimic în afara config/theme.ts.");
}
