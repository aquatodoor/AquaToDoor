/**
 * Parcurge toate rutele indexabile ale unui site pornit și verifică: cod 200
 * fără redirect, un singur H1, titlu și descriere unice, canonical corect, fără
 * `noindex`, ierarhia titlurilor, reperele paginii și imaginea de distribuire.
 * Apoi cere o dată fiecare link intern (și cu parametri), imagine și ancoră din
 * pagini, ca să nu rămână nimic rupt. Legăturile externe nu se deschid.
 * Pagina se citește cu JavaScript oprit, deci exact ce trimite serverul.
 *
 * Antetul `X-Robots-Tag` trebuie să se potrivească cu mediul: pe domeniul
 * principal (sau cu `--productie`) paginile indexabile nu au `noindex`, iar în
 * orice alt loc toate îl au, ca un mediu de test să nu ajungă în Google.
 *
 *   npm run check:seo -- http://localhost:3000
 *   npm run check:seo -- https://apapotabila.md
 */
import { chromium } from "@playwright/test";
import { rute } from "../config/rute.ts";
import { site } from "../config/site.ts";

const argumente = process.argv.slice(2);
const baza = argumente.find((a) => !a.startsWith("--"));
if (!baza) {
  console.error("Folosire: npm run check:seo -- <url de bază> [--productie]");
  process.exit(2);
}
const productie = argumente.includes("--productie") || new URL(baza).hostname === site.domeniu.principal;

const principal = `https://${site.domeniu.principal}`;
/** Un link absolut spre unul dintre acestea este tot intern. */
const proprii = [site.domeniu.principal, ...site.domeniu.secundare].flatMap((d) =>
  ["https://", "http://"].flatMap((p) => [`${p}${d}`, `${p}www.${d}`]),
);
const absolut = (cale: string) => principal + (cale === "/" ? "" : cale);
/** Adresa de pe domeniul principal, cerută de la serverul verificat. */
const local = (adresa: string) => {
  const { pathname, search } = new URL(adresa, principal);
  return new URL(pathname + search, baza).href;
};

const erori: string[] = [];
const atentionari: string[] = [];

const browser = await chromium.launch();
const context = await browser.newContext({ javaScriptEnabled: false });
const pagina = await context.newPage();
const cere = context.request;

const sitemap = await cere.get(local("/sitemap.xml"));
if (!sitemap.ok()) erori.push(`/sitemap.xml: cod ${sitemap.status()}`);
const xml = await sitemap.text();
const citeste = (eticheta: string) => [...xml.matchAll(new RegExp(`<${eticheta}>(.*?)</${eticheta}>`, "g"))].map((m) => m[1]);
const adrese = citeste("loc");
const dinSitemap = new Set(adrese.map((a) => new URL(a).pathname));
for (const adresa of adrese) {
  if (adresa !== absolut(new URL(adresa).pathname)) erori.push(`sitemap: adresă în afara domeniului principal: ${adresa}`);
}

const robots = await (await cere.get(local("/robots.txt"))).text();
const blocate = [...robots.matchAll(/^Disallow:\s*(\S+)/gm)].map((m) => m[1]);

// din registru: o rută fixă indexabilă care lipsește din sitemap trebuie văzută
const fixe = Object.values(rute).filter((r) => r.indexare && !r.cale.includes("["));
for (const { cale } of fixe) if (!dinSitemap.has(cale)) erori.push(`${cale}: rută indexabilă lipsă din sitemap`);

const deVizitat = [...new Set([...dinSitemap, ...fixe.map((r) => r.cale)])];
const vazute = new Set(deVizitat);
const titluri = new Map<string, string>();
const descrieri = new Map<string, string>();
const rezumat: { cale: string; titlu: number; descriere: number }[] = [];
/** Ținta fiecărui link intern sau imagine, cu prima pagină care o folosește. */
const tinte = new Map<string, string>();
const faraIndex: string[] = [];

for (let i = 0; i < deVizitat.length; i++) {
  const cale = deVizitat[i];
  const raspuns = await pagina.goto(local(cale));
  const cod = raspuns?.status() ?? 0;
  const date = await pagina.evaluate((proprii) => {
    const continut = (selector: string, atribut = "content") => document.querySelector(selector)?.getAttribute(atribut) ?? "";
    return {
      titlu: document.title,
      descriere: continut('meta[name="description"]'),
      canonical: [...document.querySelectorAll('link[rel="canonical"]')].map((l) => l.getAttribute("href") ?? ""),
      robots: continut('meta[name="robots"]'),
      imagine: continut('meta[property="og:image"]'),
      og: continut('meta[property="og:title"]'),
      twitter: continut('meta[name="twitter:card"]'),
      niveluri: [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((t) => Number(t.tagName[1])),
      repere: ["header", "nav", "main", "footer"].filter((r) => !document.querySelector(r)),
      // și cele absolute spre domeniul propriu (inclusiv cele secundare)
      legaturi: [...document.querySelectorAll("a[href]")]
        .map((a) => a.getAttribute("href")!)
        .filter((h) => h.startsWith("/") || proprii.some((d) => h === d || h.startsWith(`${d}/`) || h.startsWith(`${d}?`))),
      imagini: [...document.querySelectorAll("img[src^='/']")].map((i) => i.getAttribute("src")!),
      ancore: [...document.querySelectorAll("a[href^='#']")]
        .map((a) => a.getAttribute("href")!.slice(1))
        .filter((id) => !id || !document.getElementById(decodeURIComponent(id))),
    };
  }, proprii);
  const gresit = (mesaj: string) => erori.push(`${cale}: ${mesaj}`);
  const inSitemap = dinSitemap.has(cale);
  const neindexabila = date.robots.includes("noindex");

  if (cod !== 200) {
    gresit(`cod ${cod}`);
    continue;
  }
  for (const adresa of [...date.legaturi, ...date.imagini]) {
    const tinta = new URL(adresa, principal);
    // alt domeniu propriu sau http: trimite printr-un redirect, deci linkul e scris greșit
    if (tinta.origin !== principal && proprii.includes(tinta.origin)) erori.push(`${cale}: link spre ${adresa}, nu spre ${principal}`);
    if (tinta.origin !== principal || /^\/(panou|api)(\/|$)/.test(tinta.pathname)) continue;
    if (!tinte.has(tinta.pathname + tinta.search)) tinte.set(tinta.pathname + tinta.search, cale);
  }
  for (const id of date.ancore) gresit(`ancora #${id} nu duce nicăieri`);
  for (const legatura of date.legaturi) {
    const tinta = new URL(legatura, principal);
    if (tinta.origin !== principal || tinta.search || /^\/(panou|api|media|og)(\/|$)/.test(tinta.pathname)) continue;
    if (!vazute.has(tinta.pathname)) {
      vazute.add(tinta.pathname);
      deVizitat.push(tinta.pathname);
    }
  }
  if (neindexabila) {
    faraIndex.push(cale);
    if (inSitemap) gresit("este în sitemap, dar are noindex");
    continue;
  }

  const antet = raspuns?.headers()["x-robots-tag"] ?? "";
  if (productie && antet.includes("noindex")) gresit(`X-Robots-Tag: ${antet}`);
  if (!productie && !antet.includes("noindex")) gresit("mediu de test fără X-Robots-Tag: noindex");
  if (!inSitemap) gresit("pagină indexabilă, legată din site, dar lipsă din sitemap");
  if (raspuns?.request().redirectedFrom()) gresit("răspunde printr-un redirect");
  if (blocate.some((prefix) => cale.startsWith(prefix))) gresit("este blocată în robots.txt");
  const h1 = date.niveluri.filter((n) => n === 1).length;
  if (h1 !== 1) gresit(`${h1} elemente H1`);
  date.niveluri.forEach((nivel, j) => {
    if (nivel > (date.niveluri[j - 1] ?? 0) + 1) gresit(`titlu H${nivel} după H${date.niveluri[j - 1] ?? "nimic"}`);
  });
  if (date.repere.length) gresit(`lipsesc elementele ${date.repere.join(", ")}`);

  for (const [fel, valoare, vazuteDeja] of [
    ["titlu", date.titlu, titluri],
    ["descriere", date.descriere, descrieri],
  ] as const) {
    if (!valoare) gresit(`fără ${fel}`);
    else if (vazuteDeja.has(valoare.toLowerCase())) gresit(`${fel} identic cu ${vazuteDeja.get(valoare.toLowerCase())}`);
    else vazuteDeja.set(valoare.toLowerCase(), cale);
  }
  if (date.canonical.length !== 1 || date.canonical[0] !== absolut(cale)) {
    gresit(`canonical ${JSON.stringify(date.canonical)}, așteptat ${absolut(cale)}`);
  }
  if (!date.og || date.twitter !== "summary_large_image") gresit("Open Graph sau Twitter Card incomplet");
  if (!date.imagine.startsWith(`${principal}/`)) gresit("fără imagine de distribuire");
  else {
    const imagine = await cere.get(local(date.imagine));
    if (imagine.status() !== 200 || !imagine.headers()["content-type"]?.startsWith("image/")) {
      gresit(`imaginea de distribuire: cod ${imagine.status()}`);
    }
  }

  rezumat.push({ cale, titlu: date.titlu.length, descriere: date.descriere.length });
  if (date.titlu.length < 30 || date.titlu.length > 65) atentionari.push(`${cale}: titlu de ${date.titlu.length} caractere`);
  if (date.descriere.length < 110 || date.descriere.length > 165) {
    atentionari.push(`${cale}: descriere de ${date.descriere.length} caractere`);
  }
}

for (const adresa of citeste("image:loc")) {
  const imagine = await cere.get(local(adresa));
  if (imagine.status() !== 200) erori.push(`sitemap: imaginea ${adresa} are codul ${imagine.status()}`);
}

for (const [tinta, pagina] of tinte) {
  const raspuns = await cere.get(local(tinta));
  if (raspuns.status() >= 400) erori.push(`${pagina}: link rupt ${tinta} (cod ${raspuns.status()})`);
}

await browser.close();

console.log(
  productie
    ? "Verificat ca producție: paginile indexabile nu trebuie să aibă noindex.\n"
    : "Verificat ca mediu de test: toate paginile trebuie să aibă X-Robots-Tag: noindex.\n",
);
console.log("titlu  descriere  cale");
for (const r of rezumat) console.log(`${String(r.titlu).padStart(5)}  ${String(r.descriere).padStart(9)}  ${r.cale}`);
console.log(`\nLinkuri interne și imagini verificate: ${tinte.size}.`);
if (faraIndex.length) console.log(`Pagini cu noindex (de confirmat că așa trebuie): ${faraIndex.join(", ")}`);
if (atentionari.length) {
  console.warn(`\nDe scurtat sau de completat (${atentionari.length}):`);
  for (const a of atentionari) console.warn(`  - ${a}`);
}
if (erori.length) {
  console.error(`\n${erori.length} probleme:`);
  for (const e of erori) console.error(`  - ${e}`);
  process.exitCode = 1;
} else {
  console.log(`\n${rezumat.length} pagini indexabile: cod 200, H1 unic, titlu și descriere unice, canonical corect.`);
}
