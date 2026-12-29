/**
 * Sistemul de culori (Task 03). Valorile așteptate se citesc din config/theme.ts,
 * deci testele rămân valabile și după schimbarea paletei.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import type { NumeCuloare } from "../config/nuante";
import { theme } from "../config/theme";
import { amprentaTema, hex, numeCulori } from "../lib/culoare";
import { nou, toate } from "./adrese";

const canale = (culoare: string) => [1, 3, 5].map((i) => parseInt(culoare.slice(i, i + 2), 16));

/** Rotunjirile browserului și ale imaginilor pot diferi cu o unitate sau două. */
function aceeasiCuloare(primita: number[], nume: NumeCuloare, toleranta = 1) {
  canale(hex(nume)).forEach((canal, i) => {
    expect(Math.abs(primita[i] - canal), `${nume}: ${primita} în loc de ${hex(nume)}`).toBeLessThanOrEqual(
      toleranta,
    );
  });
}

test("fiecare nuanță din hex() este cea calculată de browser", async ({ page }) => {
  await page.goto("/");
  const dinBrowser = await page.evaluate((nume) => {
    const panza = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    return nume.map((n) => {
      const element = document.createElement("div");
      element.style.color = `var(--tema-${n})`;
      document.body.append(element);
      const calculat = getComputedStyle(element).color;
      element.remove();
      const alfa = Number(calculat.match(/\/\s*([\d.]+)\)/)?.[1] ?? 1);
      panza.clearRect(0, 0, 1, 1);
      panza.fillStyle = calculat.replace(/\s*\/\s*[\d.]+\)/, ")");
      panza.fillRect(0, 0, 1, 1);
      return { rgb: [...panza.getImageData(0, 0, 1, 1).data.slice(0, 3)], alfa };
    });
  }, numeCulori);

  numeCulori.forEach((nume, i) => {
    aceeasiCuloare(dinBrowser[i].rgb, nume);
    const opacitate = hex(nume).length === 9 ? parseInt(hex(nume).slice(7), 16) / 255 : 1;
    expect(dinBrowser[i].alfa, nume).toBeCloseTo(opacitate, 2);
  });
});

/** Culorile unor puncte dintr-o imagine servită de site. */
function pixeli(page: Page, adresa: string, puncte: [number, number][]) {
  return page.evaluate(
    async ({ adresa, puncte }) => {
      const imagine = await createImageBitmap(await (await fetch(adresa)).blob());
      const panza = new OffscreenCanvas(imagine.width, imagine.height).getContext("2d")!;
      panza.drawImage(imagine, 0, 0);
      return {
        latime: imagine.width,
        inaltime: imagine.height,
        culori: puncte.map(([x, y]) => [...panza.getImageData(x, y, 1, 1).data.slice(0, 3)]),
      };
    },
    { adresa, puncte },
  );
}

test("theme-color și manifestul vin din temă", async ({ page, request }) => {
  for (const cale of ["/", "/panou", `/${nou()}`, `/produs/${nou()}`]) {
    await page.goto(cale);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", hex("primary"));
  }

  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.theme_color).toBe(hex("primary"));
  expect(manifest.background_color).toBe(hex("fundal"));
  expect(manifest.icons[0].src).toBe(`/icon?v=${amprentaTema()}`);
});

test("iconița este semnul din siglă, pe alb", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", /^\/icon\b/);
  const { latime, culori } = await pixeli(page, "/icon", [
    // fondul, apoi A și D
    [20, 256],
    [160, 230],
    [400, 170],
  ]);
  expect(latime).toBe(512);
  aceeasiCuloare(culori[0], "suprafata", 2);
  // albastrul siglei: canalul albastru domină
  for (const [r, g, b] of culori.slice(1)) {
    expect(b).toBeGreaterThan(150);
    expect(b - Math.max(r, g)).toBeGreaterThan(40);
  }
});

test("imaginea Open Graph este desenată cu culorile temei", async ({ page }) => {
  await page.goto("/produse");
  const anunt = await page.locator('meta[property="og:image"]').getAttribute("content");
  const { pathname, search } = new URL(anunt!);
  expect(pathname).toBe("/og/pagina/produse");
  // amprenta temei, apoi cea a titlului
  expect(search).toMatch(new RegExp(`^\\?v=${amprentaTema()}-[0-9a-f]{8}$`));

  // fundalul este fotografia de sus, cu sigla deasupra titlului; din temă vine culoarea textului
  const imagine = await pixeli(page, pathname + search, [[96, 88]]);
  expect([imagine.latime, imagine.inaltime]).toEqual([1200, 630]);
  const [r, , b] = imagine.culori[0];
  expect(b - r).toBeGreaterThan(60);

  // titlul este scris cu ink: cel puțin un punct de pe mijlocul primului rând
  const titlu = await pixeli(
    page,
    pathname + search,
    Array.from({ length: 3 }, (_, rand) =>
      Array.from({ length: 400 }, (_, i) => [72 + i, 160 + rand * 8] as [number, number]),
    ).flat(),
  );
  const ink = canale(hex("ink"));
  expect(titlu.culori.some((p) => p.every((canal, i) => Math.abs(canal - ink[i]) <= 8))).toBe(true);
});

test("imaginile necunoscute dau 404", async ({ request }) => {
  for (const cale of ["/og/pagina/nu-exista", "/og/pagina/produs", "/og/alt/acasa", "/og/pagina"]) {
    expect((await request.get(cale)).status(), cale).toBe(404);
  }
});

/** Textul cu contrast sub pragul WCAG AA, așa cum îl randează browserul. */
function textSlab(page: Page) {
  return page.evaluate(() => {
    const panza = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const pixel = (culoare: string) => {
      panza.clearRect(0, 0, 1, 1);
      panza.fillStyle = culoare;
      panza.fillRect(0, 0, 1, 1);
      return [...panza.getImageData(0, 0, 1, 1).data];
    };
    const luminanta = (rgb: number[]) => {
      const [r, g, b] = rgb.map((c) => {
        const v = c / 255;
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const fundal = (element: Element | null): number[] => {
      if (!element) return [255, 255, 255, 255];
      const culoare = pixel(getComputedStyle(element).backgroundColor);
      return culoare[3] === 255 ? culoare : fundal(element.parentElement);
    };

    let verificate = 0;
    const slabe: string[] = [];
    for (const element of document.body.querySelectorAll("*")) {
      const text = [...element.childNodes]
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent!.trim())
        .join(" ")
        .trim();
      const { width } = element.getBoundingClientRect();
      if (!text || width <= 1 || element.closest("style, script, svg, nextjs-portal")) continue;

      const stil = getComputedStyle(element);
      const marime = parseFloat(stil.fontSize);
      const mare = marime >= 24 || (marime >= 18.66 && Number(stil.fontWeight) >= 700);
      const [mic, marele] = [luminanta(pixel(stil.color).slice(0, 3)), luminanta(fundal(element).slice(0, 3))].sort(
        (a, b) => a - b,
      );
      const raport = (marele + 0.05) / (mic + 0.05);
      verificate++;
      if (raport < (mare ? 3 : 4.5)) slabe.push(`${text.slice(0, 40)}: ${raport.toFixed(2)}`);
    }
    return { verificate, slabe };
  });
}

for (const cale of [...toate.map((r) => r.cale), "/panou", "/adresa-care-nu-exista"]) {
  test(`contrastul textului randat: ${cale}`, async ({ page }) => {
    await page.goto(cale, { waitUntil: "networkidle" });
    const { verificate, slabe } = await textSlab(page);
    expect(verificate).toBeGreaterThan(0);
    expect(slabe).toEqual([]);
  });
}

test("pagina de componente arată toate culorile din temă", async ({ page }) => {
  await page.goto("/design-system");
  for (const [nume, valoare] of Object.entries(theme)) {
    const element = page.getByRole("listitem").filter({ has: page.getByText(nume, { exact: true }) });
    await expect(element.first()).toContainText(valoare, { ignoreCase: true });
  }
});

const ruleaza = (script: string, ...argumente: string[]) =>
  spawnSync(process.execPath, [`scripts/${script}`, ...argumente], { encoding: "utf8" });

test("proiectul nu are culori în afara temei și perechile trec contrastul", () => {
  for (const script of ["check-culori.mts", "check-contrast.mts"]) {
    const rulare = ruleaza(script);
    expect(rulare.stderr).toBe("");
    expect(rulare.status).toBe(0);
  }
});

/** În afara proiectului, ca fișierele greșite să nu ajungă în verificarea de tipuri a build-ului. */
const dosarTemporar = () => mkdtempSync(join(tmpdir(), "culori-"));

/**
 * Șirurile greșite au un „·” în mijlocul culorii, scos la scriere: altfel acest
 * fișier ar pica el însuși verificarea.
 */
const fisierCu = (dosar: string, nume: string, linii: string[]) => {
  mkdirSync(dirname(join(dosar, nume)), { recursive: true });
  writeFileSync(join(dosar, nume), `${linii.join("\n").replaceAll("·", "")}\n`);
};

const gresite: Record<string, string[]> = {
  "scrise direct": [
    "#·f00",
    "#·0B6FB8",
    "0x·ffffff",
    "rg·b(0 0 0)",
    "hs·la(0, 0%, 0%, 0.5)",
    "okl·ch(50% 0.1 200)",
    "color: r·ed",
    "border: 1px solid bl·ack",
    'fill="wh·ite"',
    "bg-sky-·500",
    "hover:text-wh·ite",
    "border-t-zinc-·200/50",
    "bg-[tom·ato]",
    "var(--color-red-·500)",
  ],
  "în clase arbitrare, unde _ ține loc de spațiu": [
    '<i className="border-[2px_solid_#·ff0000]" />',
    '<i className="bg-[linear-gradient(90deg,_#·ff0000,_#·00ff00)]" />',
    '<i className="shadow-[0_0_4px_rg·b(255_0_0)]" />',
    '<i className="shadow-[0_0_4px_#·000]" />',
    '<i className="shadow-[0_0_0_1px_hs·l(0_0%_0%)]" />',
    '<i className="drop-shadow-[0_1px_1px_okl·ch(0.2_0.1_200)]" />',
    '<i className="bg-[url(x.svg)_#·fff]" />',
    '<i className="bg-[#·ff0000_50%]" />',
    '<i className="shadow-[0_2px_8px_bl·ack]" />',
    '<i className="border-[1px_solid_r·ed]" />',
    '<i className="bg-[linear-gradient(r·ed,bl·ue)]" />',
    '<i className="[color:r·ed]" />',
    '<i className="md:[box-shadow:0_0_2px_Bl·ack]" />',
  ],
  "cu nume, în cod": [
    '<i style={{ color: activ ? "r·ed" : "bl·ue" }} />',
    'ctx.fillStyle = "r·ed";',
    "ctx.strokeStyle = 'wh·ite';",
    'new THREE.Color("wh·ite");',
    'new Color("sky·blue");',
    '<meshBasicMaterial args={["bl·ack"]} />',
    '<meshStandardMaterial emissive="or·ange" />',
    'const a = { color: "R·ed" };',
    "const b = { color: R·ED };",
    'const culoare = "r·ed";',
    "ctx.addColorStop(0, `tom·ato`);",
    'const g = "linear-gradient(to right, go·ld, na·vy)";',
    "new THREE.Color(·1, 0, 0);",
    "material.color.setHSL(·0.5, 1, 0.5);",
  ],
};

for (const [fel, linii] of Object.entries(gresite)) {
  test(`check:culori prinde culorile ${fel}`, () => {
    const dosar = dosarTemporar();
    fisierCu(dosar, "gresit.tsx", linii);

    const rulare = ruleaza("check-culori.mts", dosar);
    expect(rulare.status).toBe(1);
    for (const [i, linie] of linii.entries()) {
      expect(rulare.stderr, linie.replaceAll("·", "")).toContain(`gresit.tsx:${i + 1} `);
    }
  });
}

test("check:culori prinde declarațiile CSS întinse pe mai multe linii", () => {
  const dosar = dosarTemporar();
  fisierCu(dosar, "gresit.css", [
    ".a {",
    "  background-image: linear-gradient(",
    "    90deg,",
    "    r·ed,",
    "    bl·ue",
    "  );",
    "}",
    ".b {",
    "  box-shadow:",
    "    0 0 4px",
    "    bl·ack;",
    "}",
  ]);

  const rulare = ruleaza("check-culori.mts", dosar);
  expect(rulare.status).toBe(1);
  for (const linie of [4, 5, 11]) expect(rulare.stderr).toContain(`gresit.css:${linie} `);
});

test("check:culori nu semnalează text obișnuit sau clase fără culori", () => {
  const dosar = dosarTemporar();
  fisierCu(dosar, "bun.css", [
    "/* roșu, r·ed și gold doar într-un comentariu */",
    'a::before { content: "r·ed"; font-family: "T·an Sans"; }',
    "a { color: var(--tema-ink); fill: currentColor; background: url(/r·ed.svg) transparent; }",
    ".gold-banner:hover { transition: color 0.2s; animation-name: gold-shine; }",
  ]);
  fisierCu(dosar, "bun.tsx", [
    'const text = "Apă de izvor în bidon verde, cu livrare în Chișinău";',
    'const marca = "Red Bull nu vindem";',
    "const reducere = redus ? pret : 0;",
    'redirect("/produse");',
    '<a href="#continut">{text}</a>',
    '<i className="grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] w-[calc(100%_-_2rem)]" />',
    '<i className="data-[state=open]:hidden [&_a]:underline before:content-[\'alb\']" />',
    '<i className="bg-[url(/img/r·ed.svg)] shadow-[0_0_0_1px_var(--tema-linie)]" />',
    '<i className="transition-[color,background-color] text-[length:var(--marime)] text-primary" />',
    'const forma = "rect";',
    "const lista = [produs, pret];",
  ]);
  // textele de interfață pot fi un singur cuvânt care e și nume de culoare
  fisierCu(dosar, "dictionare/ro.ts", ['export const ro = { floare: "vio·let", piatra: "cor·al" };']);

  const rulare = ruleaza("check-culori.mts", dosar);
  expect(rulare.stderr).toBe("");
  expect(rulare.status).toBe(0);
});

test("check:contrast prinde o pereche neverificată", () => {
  const dosar = dosarTemporar();
  const linii = [
    '<p className="text-secondary" />',
    '<p className="bg-nature text-ink" />',
    '<p className="bg-accent hover:text-suprafata" />',
    '<p className="text-sm text-nature" />',
    '<p className="text-2xl sm:text-base text-nature" />',
    '<p className="text-(--tema-secondary)" />',
    '<p className="text-[var(--color-accent)]" />',
    '<p style={{ color: "var(--tema-piatra)" }} />',
    '<p style={{ backgroundColor: "var(--tema-linie-camp)" }} />',
    '<p style={{ color: "var(--tema-suprafata)", background: "var(--tema-accent)" }} />',
  ];
  fisierCu(dosar, "gresit.tsx", linii);

  const rulare = ruleaza("check-contrast.mts", dosar);
  expect(rulare.status).toBe(1);
  for (const mesaj of [
    "text-secondary nu este o culoare de text",
    "text-ink pe bg-nature",
    "text-suprafata pe bg-accent",
    "text-nature este permis numai la text mare",
    "text-secondary nu este",
    "text-accent nu este o culoare de text",
    "color: piatra nu este",
    "background: linie-camp nu este",
    "color suprafata pe background accent",
  ]) {
    expect(rulare.stderr).toContain(mesaj);
  }
  expect(rulare.stderr.match(/permis numai la text mare/g)).toHaveLength(2);
});

test("check:contrast judecă elementele grafice la pragul 3:1", () => {
  const dosar = dosarTemporar();
  fisierCu(dosar, "bun.tsx", [
    "export const A = () => (",
    "  <>",
    '    <svg className="size-4 text-nature"><path d="M0 0" /></svg>',
    '    <Iconita nume="frunza" className={cx("size-4", activ && "text-nature")} />',
    "    <svg",
    '      viewBox="0 0 8 8"',
    '      className="text-linie-camp"',
    "    />",
    '    <svg style={{ color: "var(--tema-nature)" }} />',
    "  </>",
    ");",
  ]);
  const bun = ruleaza("check-contrast.mts", dosar);
  expect(bun.stderr).toBe("");
  expect(bun.status).toBe(0);

  const gresit = dosarTemporar();
  fisierCu(gresit, "gresit.tsx", [
    "export const B = () => (",
    "  <>",
    // sub 3:1, deci nici ca element grafic
    '    <svg className="text-secondary" />',
    // un SVG cu text este text
    '    <svg className="text-sm text-nature"><text>9 L</text></svg>',
    // pictograma nu scutește textul de lângă ea
    '    <p className="text-sm text-nature"><Iconita nume="frunza" />în stoc</p>',
    "  </>",
    ");",
  ]);
  const rau = ruleaza("check-contrast.mts", gresit);
  expect(rau.status).toBe(1);
  expect(rau.stderr).toContain("text-secondary nu este o culoare de text");
  expect(rau.stderr.match(/permis numai la text mare/g)).toHaveLength(2);
});

test("check:contrast acceptă folosirile permise", () => {
  const dosar = dosarTemporar();
  fisierCu(dosar, "bun.tsx", [
    '<h2 className="text-3xl font-semibold text-nature" />',
    '<h3 className="text-xl font-bold text-nature md:text-4xl" />',
    '<p className="text-sm text-(--tema-ink-slab)" />',
    '<p style={{ color: "var(--tema-ink)", background: "var(--tema-spuma)" }} />',
    '<button className="bg-accent text-ink hover:bg-accent-hover disabled:text-ink-dezactivat" />',
  ]);

  const rulare = ruleaza("check-contrast.mts", dosar);
  expect(rulare.stderr).toBe("");
  expect(rulare.status).toBe(0);
});
