/**
 * Fundația SEO (Task 08) pe build-ul de producție. Rulează după celelalte teste
 * de producție, ca datele să nu se schimbe în timpul parcurgerii site-ului.
 */
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { request as cerereHttp, type IncomingHttpHeaders } from "node:http";
import { connect, createServer, type AddressInfo, type Socket } from "node:net";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { caleCurata, cheieCale } from "../lib/cai";
import { ro } from "../dictionare/ro";
import { potriveste } from "../lib/cautare";
import { textProdus } from "../lib/seo/compune";
import { alternativeLimbi } from "../lib/seo/limbi";
import { compuneDescriere, compuneTitlu, taie } from "../lib/seo/text";
import { intraCa } from "./ajutor-panou";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

const PRINCIPAL = "https://apapotabila.md";
const sufix = () => randomUUID().slice(0, 6);

/** Cache-ul nu știe de scrierile făcute direct în bază de teste. */
async function invalideaza(baseURL: string) {
  const raspuns = await fetch(new URL("/api/invalideaza", baseURL), {
    method: "POST",
    headers: { authorization: `Bearer ${envTest.SECRET_INTERN}` },
  });
  expect(raspuns.status).toBe(204);
}

/** Cerere cu antetul Host ales, fără a urma redirecturile. */
function cere(baseURL: string, cale: string, antete: Record<string, string> = {}) {
  const { hostname, port } = new URL(baseURL);
  return new Promise<{ cod: number; antete: IncomingHttpHeaders }>((rezolva, respinge) => {
    cerereHttp({ host: hostname, port, path: cale, headers: antete }, (raspuns) => {
      raspuns.resume();
      rezolva({ cod: raspuns.statusCode ?? 0, antete: raspuns.headers });
    })
      .on("error", respinge)
      .end();
  });
}

/** Un releu spre baza de test care întârzie fiecare pachet, ca o bază aflată în rețea. */
async function bazaLenta(ms: number) {
  const tinta = new URL(envTest.DATABASE_URL);
  const legaturi = new Set<Socket>();
  const releu = createServer((client) => {
    const baza = connect(Number(tinta.port), tinta.hostname);
    for (const [de, spre] of [[client, baza], [baza, client]]) {
      legaturi.add(de);
      de.on("data", (date) => setTimeout(() => spre.writable && spre.write(date), ms));
      de.on("error", () => spre.destroy());
      de.on("close", () => setTimeout(() => spre.destroy(), ms));
    }
  });
  await new Promise<void>((gata) => releu.listen(0, "127.0.0.1", gata));
  return {
    url: envTest.DATABASE_URL.replace(tinta.host, `127.0.0.1:${(releu.address() as AddressInfo).port}`),
    inchide() {
      for (const legatura of legaturi) legatura.destroy();
      releu.close();
    },
  };
}

/** Al doilea server de producție, pe același build, cu altă adresă a bazei. */
async function pornesteServer(bazaDeDate: string) {
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "0"], {
    env: { ...process.env, ...envTest, DATABASE_URL: bazaDeDate },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let iesire = "";
  const url = await new Promise<string>((gata, esec) => {
    for (const flux of [server.stdout, server.stderr]) {
      flux.on("data", (date) => {
        iesire += date;
        const gasit = /http:\/\/localhost:(\d+)/.exec(iesire);
        if (gasit && /Ready/.test(iesire)) gata(gasit[0]);
      });
    }
    server.on("exit", () => esec(new Error(`Serverul nu a pornit: ${iesire}`)));
  });
  return { url, opreste: () => server.kill() };
}

test("cu baza lentă, o adresă fără pagină dă 404 sau 308, nu 500", async () => {
  const vechi = `/produs/lent-${sufix()}`;
  await db.redirect.create({ data: { deLa: vechi, catre: "/produse" } });
  const baza = await bazaLenta(30);
  const server = await pornesteServer(baza.url);
  try {
    for (const [cale, cod] of [[`/produs/nu-exista-${sufix()}`, 404], [vechi, 308]] as const) {
      // tabela de redirecturi e rece, iar produsele sunt deja în cache: citirea
      // ei cade în timpul randării paginii
      await invalideaza(server.url);
      await fetch(new URL("/produse", server.url));
      // o cerere din browser care nu trece prin verificarea din Proxy
      expect((await cere(server.url, cale, { "sec-fetch-dest": "empty" })).cod, cale).toBe(cod);
    }
  } finally {
    server.opreste();
    baza.inchide();
    await db.redirect.delete({ where: { deLa: vechi } });
  }
});

/** Rulează în pagină: cuvintele din titluri ajunse pe două rânduri sau ieșite din titlu. */
function cuvinteRupteInTitluri() {
  const rupte: string[] = [];
  for (const titlu of document.querySelectorAll("main h1, main h2:not(.sr-only), main h3")) {
    const margine = titlu.getBoundingClientRect().right;
    const texte = document.createTreeWalker(titlu, NodeFilter.SHOW_TEXT);
    for (let nod = texte.nextNode(); nod; nod = texte.nextNode()) {
      for (const cuvant of nod.textContent!.matchAll(/[^\s\-]+/g)) {
        const interval = document.createRange();
        interval.setStart(nod, cuvant.index);
        interval.setEnd(nod, cuvant.index + cuvant[0].length);
        const bucati = [...interval.getClientRects()].filter((b) => b.width > 0.5);
        if (bucati.some((b) => Math.abs(b.top - bucati[0].top) > b.height / 2 || b.right > margine + 1)) rupte.push(cuvant[0]);
      }
    }
  }
  return rupte;
}

test("adresa canonică, cheia de redirect și textele pentru căutare", () => {
  expect(caleCurata("/PRODUSE/")).toBe("/produse");
  expect(caleCurata("/ro/Produs/X//")).toBe("/produs/x");
  expect(caleCurata("/ro")).toBe("/");
  expect(caleCurata("/roata")).toBe("/roata");
  // secvențele codificate nu se ating, altfel ar apărea un redirect fără rost
  expect(caleCurata("/pagin%C4%83")).toBe("/pagin%C4%83");
  expect(cheieCale("https://vechi.test/Pagin%C4%83-Veche.html/?a=1")).toBe("/pagină-veche.html");
  expect(cheieCale("/Pagină-Veche.html")).toBe("/pagină-veche.html");
  expect(cheieCale("/100%")).toBe("/100%");

  // cu tot cu punctele de suspensie, textul nu trece de limită
  expect(taie("unu doi trei patru", 12)).toBe("unu doi…");
  expect(taie("unu doi trei patru", 13)).toBe("unu doi trei…");
  const titlu = compuneTitlu("Pachete de apă", [": preț și livrare", " la domiciliu", " în Moldova"]);
  expect(titlu).toBe("Pachete de apă: preț și livrare la domiciliu în Moldova");
  expect(compuneTitlu("x".repeat(90), []).length).toBeLessThanOrEqual(60);
  const descriere = compuneDescriere("Scurt", ["Prima propoziție.", "a".repeat(200), "A doua."]);
  expect(descriere).toBe("Scurt. Prima propoziție. A doua.");
  expect(compuneDescriere("cuvânt ".repeat(60), []).length).toBeLessThanOrEqual(160);

  const gasit = potriveste("apa 9 l");
  expect(gasit("Apă în bidoane de 9 litri")).toBe(true);
  expect(gasit("Apă în bidoane de 19 litri")).toBe(false);
  expect(potriveste("0.5")("sticlă 0,5 l")).toBe(true);
  expect(potriveste("   ")("orice")).toBe(false);
});

test("hreflang apare numai când limba e activă și pagina e tradusă", () => {
  expect(alternativeLimbi("/produse", { ru: true }, ["ro"])).toBeUndefined();
  expect(alternativeLimbi("/produse", { ru: false }, ["ro", "ru"])).toBeUndefined();
  expect(alternativeLimbi("/produse", { ru: true }, ["ro", "ru"])).toEqual({
    ro: "/produse",
    ru: "/ru/produse",
    "x-default": "/produse",
  });
  expect(alternativeLimbi("/", { ru: true }, ["ro", "ru"])?.ru).toBe("/ru");
});

test("domeniul, www, https, majusculele și slash-ul final: un singur salt", async ({ baseURL }) => {
  const http = { "x-forwarded-proto": "http" };
  const https = { "x-forwarded-proto": "https" };
  const cazuri: [string, Record<string, string>, string][] = [
    ["/PRODUSE/", {}, "/produse"],
    ["/produse/", {}, "/produse"],
    ["/ro/Produse/?sortare=pret", {}, "/produse?sortare=pret"],
    ["/Produs/Produs-De-Test-9-Litri/", {}, "/produs/produs-de-test-9-litri"],
    ["/Produse/?a=B", { host: "aquatodoor.md", ...http }, `${PRINCIPAL}/produse?a=B`],
    ["/ro/produse?a=B&a=C", { host: "www.aquatodoor.md", ...https }, `${PRINCIPAL}/produse?a=B&a=C`],
    ["/PRODUSE/", { host: "www.apapotabila.md", ...https }, `${PRINCIPAL}/produse`],
    ["/", { host: "apapotabila.md", ...http }, `${PRINCIPAL}/`],
    ["/contact", { host: "APAPOTABILA.MD:80", ...http }, `${PRINCIPAL}/contact`],
    ["/sitemap.xml", { host: "aquatodoor.md", ...https }, `${PRINCIPAL}/sitemap.xml`],
  ];
  for (const [cale, antete, destinatie] of cazuri) {
    const raspuns = await cere(baseURL!, cale, antete);
    expect([cale, antete.host, raspuns.cod, raspuns.antete.location]).toEqual([cale, antete.host, 308, destinatie]);
    // destinația răspunde direct, deci nu există al doilea salt
    const tinta = new URL(destinatie, baseURL);
    const apoi = await cere(baseURL!, tinta.pathname + tinta.search, { host: "apapotabila.md", ...https });
    expect([destinatie, apoi.cod]).toEqual([destinatie, 200]);
  }
  for (const antete of [{ host: "apapotabila.md", ...https }, { host: "test.exemplu.md", ...http }, {}]) {
    expect((await cere(baseURL!, "/produse", antete)).cod).toBe(200);
  }
});

test("o adresă veche cu diacritice și majuscule ajunge la destinație dintr-un salt", async ({ baseURL }) => {
  const id = sufix();
  const redirecturi = [
    // forma salvată de panou pentru `/Pagină-Veche-<id>.html`
    { deLa: cheieCale(`/Pagină-Veche-${id}.html`), catre: "/produse" },
    { deLa: cheieCale(`/produs/Sticlă-${id}`), catre: "/produs/produs-de-test-9-litri" },
    { deLa: `/produse/veche/adanca-${id}`, catre: "/oferte" },
  ];
  await db.redirect.createMany({ data: redirecturi });
  try {
    await invalideaza(baseURL!);
    const cazuri = [
      [`/Pagin%C4%83-Veche-${id}.html/?utm=1`, {}, "/produse?utm=1"],
      [`/pagin%C4%83-veche-${id}.html`, {}, "/produse"],
      [`/produs/Sticl%C4%83-${id}`, {}, "/produs/produs-de-test-9-litri"],
      [`/produse/veche/adanca-${id}`, {}, "/oferte"],
      [`/PRODUSE/veche/adanca-${id}/`, { host: "aquatodoor.md" }, `${PRINCIPAL}/oferte`],
      // ca în spatele serverului web, cu TLS terminat în față
      [`/produse/veche/adanca-${id}?utm=2`, { host: "apapotabila.md", "x-forwarded-proto": "https" }, "/oferte?utm=2"],
    ] as const;
    for (const [cale, antete, destinatie] of cazuri) {
      const raspuns = await cere(baseURL!, cale, antete);
      expect([cale, raspuns.cod, raspuns.antete.location]).toEqual([cale, 308, destinatie]);
      // browserul nu trebuie să țină minte un redirect din tabelă
      expect(raspuns.antete["cache-control"]).toBe("no-cache");
    }
  } finally {
    await db.redirect.deleteMany({ where: { deLa: { in: redirecturi.map((r) => r.deLa) } } });
    await invalideaza(baseURL!);
  }
});

test("antete de securitate, noindex în test și pagini cu slug fără memorare", async ({ request }) => {
  for (const cale of ["/", "/produs/produs-de-test-9-litri", "/panou/intrare", "/adresa-inexistenta", "/robots.txt"]) {
    const antete = (await request.get(cale)).headers();
    expect(antete["content-security-policy"], cale).toContain("frame-ancestors 'none'");
    expect(antete["content-security-policy"], cale).not.toContain("unsafe-eval");
    expect(antete["strict-transport-security"], cale).toContain("max-age=");
    expect(antete["x-content-type-options"], cale).toBe("nosniff");
    expect(antete["x-frame-options"], cale).toBe("DENY");
    expect(antete["referrer-policy"], cale).toBe("strict-origin-when-cross-origin");
    expect(antete["permissions-policy"], cale).toContain("camera=()");
    expect(antete["x-robots-tag"], cale).toContain("noindex");
    expect(antete["x-powered-by"], cale).toBeUndefined();
  }
  expect((await request.get("/produs/produs-de-test-9-litri")).headers()["cache-control"]).toBe("no-cache");
});

test("robots.txt și sitemap.xml", async ({ request, baseURL }) => {
  await invalideaza(baseURL!);
  const robots = await (await request.get("/robots.txt")).text();
  for (const cale of ["/cos", "/comanda", "/panou", "/api/"]) expect(robots).toContain(`Disallow: ${cale}\n`);
  for (const liber of ["/_next", "/media", "/og", "/produs", "/cautare"]) expect(robots).not.toContain(`Disallow: ${liber}\n`);
  expect(robots).toContain(`Sitemap: ${PRINCIPAL}/sitemap.xml`);

  const raspuns = await request.get("/sitemap.xml");
  expect(raspuns.headers()["content-type"]).toContain("xml");
  const xml = await raspuns.text();
  const produs = xml.split("<url>").find((u) => u.includes(`<loc>${PRINCIPAL}/produs/produs-de-test-9-litri</loc>`));
  expect(produs).toContain("<image:loc>https://apapotabila.md/media/produse/");
  const bazaDeDate = await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" } });
  expect(produs).toContain(`<lastmod>${bazaDeDate.actualizatLa.toISOString()}</lastmod>`);
  for (const cale of ["/cos", "/comanda", "/cautare", "/design-system", "/panou"]) {
    expect(xml).not.toContain(`<loc>${PRINCIPAL}${cale}`);
  }
});

test("metadata este în head, fără hreflang cât timp există o singură limbă", async ({ request }) => {
  const html = await (await request.get("/produs/produs-de-test-9-litri")).text();
  const head = html.slice(0, html.indexOf("</head>"));
  expect(head).toContain(`<link rel="canonical" href="${PRINCIPAL}/produs/produs-de-test-9-litri"/>`);
  for (const nume of ['name="description"', 'property="og:title"', 'property="og:url"', 'name="twitter:card"']) {
    expect(head).toContain(nume);
  }
  expect(html).not.toContain("hreflang");
});

test("sigla: în antet cu numele brandului, ca fișier și în datele structurate", async ({ page, request }) => {
  await page.goto("/");
  const sigla = page.locator("header img[src^='/sigla.svg']");
  await expect(sigla).toHaveAttribute("alt", "AquaToDoor");
  expect(await sigla.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "AquaToDoor");
  expect(await page.locator('script[type="application/ld+json"]').allInnerTexts()).toEqual(
    expect.arrayContaining([expect.stringContaining(`"logo":"${PRINCIPAL}/sigla.png"`)]),
  );

  const png = await request.get("/sigla.png");
  expect(png.headers()["content-type"]).toBe("image/png");
  const { width, height } = await sharp(await png.body()).metadata();
  // Google cere cel puțin 112 x 112
  expect(Math.min(width!, height!)).toBeGreaterThanOrEqual(112);
});

test("iconițele și manifestul", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(["512x512", "192x192", "512x512"]);
  for (const cale of [...manifest.icons.map((i: { src: string }) => i.src), "/apple-icon"]) {
    const raspuns = await request.get(cale);
    expect(raspuns.headers()["content-type"], cale).toBe("image/png");
  }
  const ico = await (await request.get("/favicon.ico")).body();
  // antet ICO: tipul 1, trei imagini
  expect([...ico.subarray(0, 6)]).toEqual([0, 0, 1, 0, 3, 0]);
});

test("imaginile Open Graph pe fiecare tip de pagină", async ({ request, baseURL }) => {
  await invalideaza(baseURL!);
  const pagini = [
    "/",
    "/produs/produs-de-test-9-litri",
    "/produse/pachete",
    "/oferte/oferta-de-test",
    "/blog/articol-de-test",
    "/blog/categorie/categorie-de-test",
  ];
  const adrese = new Set<string>();
  for (const cale of pagini) {
    const html = await (await request.get(cale)).text();
    const imagine = new URL(html.match(/property="og:image" content="([^"]+)"/)![1].replaceAll("&amp;", "&"));
    adrese.add(imagine.pathname);
    const raspuns = await request.get(imagine.pathname + imagine.search);
    expect(raspuns.headers()["content-type"], cale).toBe("image/jpeg");
    expect(raspuns.headers()["cache-control"], cale).not.toContain("immutable");
    const { width, height } = await sharp(await raspuns.body()).metadata();
    expect([width, height]).toEqual([1200, 630]);
  }
  expect(adrese.size).toBe(pagini.length);
  for (const cale of ["/og/produs/nu-exista", "/og/articol/nu-exista", "/og/alt/x", "/og/produs/a/b"]) {
    expect((await request.get(cale)).status(), cale).toBe(404);
  }
});

test("adresa imaginii se schimbă odată cu titlul", async ({ request, baseURL }) => {
  const id = sufix();
  const produs = await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" } });
  const nou = await db.produs.create({
    data: {
      slug: `seo-${id}`,
      sku: `SEO-${id}`,
      nume: `Apă pentru imagine ${id}`,
      rezumat: "Produs de test pentru imaginea de distribuire.",
      descriere: "test",
      categorieId: produs.categorieId,
      volumMl: 9000,
      pret: 4000,
      publicat: true,
      esteTest: true,
    },
  });
  const imagine = async () => {
    await invalideaza(baseURL!);
    const html = await (await request.get(`/produs/seo-${id}`)).text();
    return new URL(html.match(/property="og:image" content="([^"]+)"/)![1]).search;
  };
  try {
    const inainte = await imagine();
    await db.produs.update({ where: { id: nou.id }, data: { nume: `Alt nume ${id}` } });
    const dupa = await imagine();
    expect(dupa).not.toBe(inainte);
    await db.produs.update({ where: { id: nou.id }, data: { imagini: produs.imagini } });
    expect(await imagine()).not.toBe(dupa);
  } finally {
    await db.produs.delete({ where: { id: nou.id } });
    await invalideaza(baseURL!);
  }
});

// câmpurile nodurilor diferă după tip; testele verifică valorile, nu tipurile
type Structurat = Record<string, any> & { "@type": string }; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Nodurile JSON-LD ale unei pagini, din HTML-ul trimis de server. */
const structurate = (html: string): Structurat[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1])["@graph"]);

test("date structurate: datele de test nu se publică", async ({ request, baseURL }) => {
  await invalideaza(baseURL!);
  const tipuri = async (cale: string) => structurate(await (await request.get(cale)).text()).map((n) => n["@type"]).sort();
  expect(await tipuri("/")).toEqual(["OnlineStore", "WebSite"]);
  // pe paginile de test nici firimiturile, care ar purta numele de test
  for (const cale of ["/produs/produs-de-test-9-litri", "/oferte/oferta-de-test", "/blog/articol-de-test", "/blog/categorie/categorie-de-test"]) {
    expect(await tipuri(cale), cale).toEqual([]);
  }
  for (const cale of ["/produse", "/produse/apa-9-litri", "/oferte", "/blog"]) {
    const colectie = structurate(await (await request.get(cale)).text()).find((n) => n["@type"] === "CollectionPage")!;
    expect(colectie, cale).toBeDefined();
    expect(colectie, cale).not.toHaveProperty("mainEntity");
  }
  for (const cale of ["/contact", "/livrare-si-returnare"]) expect(await tipuri(cale), cale).toEqual(["BreadcrumbList"]);
  for (const cale of ["/cos", "/comanda", "/cautare", "/design-system", "/produs/nu-exista"]) {
    expect(await tipuri(cale), cale).toEqual([]);
  }
});

test("date structurate: corespund cu ce se vede pe pagină", async ({ page, request, baseURL }) => {
  const id = sufix();
  const test9 = await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" }, include: { categorie: true } });
  const comun = {
    rezumat: "Rezumat de probă.",
    descriere: "Descriere de probă.",
    categorieId: test9.categorieId,
    familie: `Apă de probă ${id}`,
    publicat: true,
  };
  const mare = await db.produs.create({
    data: { ...comun, slug: `ld-a-${id}`, sku: `LDA-${id}`, nume: `Bidon de probă ${id}`, volumMl: 9000, pret: 4550, stoc: 3, imagini: test9.imagini },
  });
  const mic = await db.produs.create({
    data: { ...comun, slug: `ld-b-${id}`, sku: `LDB-${id}`, nume: `Sticle de probă ${id}`, volumMl: 500, unitati: 12, pret: 9000, imagini: test9.imagini },
  });
  const autor = await db.autor.create({ data: { slug: `ld-${id}`, nume: `Autor de probă ${id}` } });
  const tema = await db.categorieBlog.findFirstOrThrow();
  const articol = await db.articol.create({
    data: {
      slug: `ld-${id}`,
      titlu: `Articol de probă ${id}`,
      rezumat: "Rezumatul articolului de probă.",
      continut: "Text.",
      autorId: autor.id,
      categorieId: tema.id,
      stare: "PUBLICAT",
      publicatLa: new Date("2026-12-01T10:00:00Z"),
    },
  });
  try {
    await invalideaza(baseURL!);
    await page.goto(`/produs/ld-a-${id}`);
    const noduri = structurate(await (await request.get(`/produs/ld-a-${id}`)).text());
    const de = (tip: string) => noduri.find((n) => n["@type"] === tip)!;
    const produsul = de("Product");
    expect(produsul.name).toBe(await page.locator("h1").innerText());
    await expect(page.getByText(produsul.description, { exact: true })).toBeVisible();
    const oferta = produsul.offers;
    expect(oferta.price).toBe("45.50");
    await expect(page.locator("main [data-pret]")).toHaveText("45,50 lei");
    await expect(page.locator("main [data-pret]")).toBeVisible();
    expect(oferta.availability).toBe("https://schema.org/InStock");
    await expect(page.locator("main [data-stoc]")).toHaveText("În stoc");
    // canonicalul și adresa din date sunt aceleași
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", produsul.url);
    for (const imagine of produsul.image as string[]) {
      expect((await request.get(new URL(imagine).pathname)).status()).toBe(200);
    }

    // codul din date este cel scris pe pagină, și la celelalte mărimi
    expect(produsul.sku).toBe(mare.sku);
    await expect(page.getByText(`Cod produs: ${produsul.sku}`, { exact: true })).toBeVisible();
    // varianta de pe altă pagină: numai adresa în date, iar codul ei e scris în pagină lângă mărimea ei
    expect(de("ProductGroup").hasVariant).toEqual([{ url: expect.stringContaining(`/produs/ld-b-${id}`) }]);
    for (const { url } of de("ProductGroup").hasVariant as { url: string }[]) {
      const link = page.locator(`main a[href="${new URL(url).pathname}"]`);
      await expect(link).toBeVisible();
      const rand = page.locator(`main [data-varianta="ld-b-${id}"]`);
      await expect(rand.getByText(`Cod produs: ${mic.sku}`, { exact: true })).toBeVisible();
      const pagina = structurate(await (await request.get(new URL(url).pathname)).text());
      expect(pagina.find((n) => n["@type"] === "Product")?.sku).toBe(mic.sku);
    }

    // cuvintele adevărate, oricât de lungi, nu se rup în titluri
    await db.produs.update({ where: { id: mare.id }, data: { nume: "Apă hipomineralizată necarbogazoasă pentru întreprinderi" } });
    await invalideaza(baseURL!);
    for (const cale of [`/produs/ld-a-${id}`, "/produse", "/design-system"]) {
      await page.goto(cale);
      for (const latime of [320, 360, 640, 1024, 1280, 1440]) {
        await page.setViewportSize({ width: latime, height: 800 });
        expect(await page.evaluate(cuvinteRupteInTitluri), `${cale} la ${latime}`).toEqual([]);
      }
    }
    // un text fără loc de rupere se rupe totuși, ca să nu lărgească pagina
    await db.produs.update({ where: { id: mare.id }, data: { nume: `Bidon ${"foarte".repeat(12)} ${id}` } });
    await invalideaza(baseURL!);
    await page.setViewportSize({ width: 360, height: 800 });
    for (const cale of [`/produs/ld-a-${id}`, "/produse"]) {
      await page.goto(cale);
      const revarsare = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(revarsare, cale).toBeLessThanOrEqual(0);
    }
    await db.produs.update({ where: { id: mare.id }, data: { nume: mare.nume } });
    await invalideaza(baseURL!);
    await page.goto(`/produs/ld-a-${id}`);

    // celelalte mărimi: în grup și ca linkuri vizibile
    expect(de("ProductGroup").name).toBe(comun.familie);
    await expect(page.getByRole("heading", { name: `${comun.familie}: alte mărimi` })).toBeVisible();
    for (const varianta of de("ProductGroup").hasVariant as { url: string }[]) {
      await expect(page.locator(`main a[href="${new URL(varianta.url).pathname}"]`)).toBeVisible();
    }

    // firimiturile: aceleași nume și linkuri ca în pagină
    const firimituri = de("BreadcrumbList").itemListElement as { name: string; item?: string }[];
    const vizibile = page.getByRole("navigation", { name: "Ești aici" }).locator("li");
    await expect(vizibile).toHaveText(firimituri.map((f) => f.name));
    expect(firimituri.map((f) => f.item && (new URL(f.item).pathname))).toEqual([
      "/",
      "/produse",
      `/produse/${test9.categorie.slug}`,
      undefined,
    ]);

    // lista conține numai produsele reale, iar numele lor sunt pe pagină
    const lista = structurate(await (await request.get("/produse")).text()).find((n) => n["@type"] === "CollectionPage")!;
    const elemente = lista.mainEntity.itemListElement as { name: string }[];
    expect(elemente.map((e) => e.name).sort()).toEqual([mare.nume, mic.nume]);

    await page.goto(`/blog/ld-${id}`);
    const postare = structurate(await (await request.get(`/blog/ld-${id}`)).text()).find((n) => n["@type"] === "BlogPosting")!;
    expect(postare.headline).toBe(await page.locator("h1").innerText());
    await expect(page.getByText(postare.description, { exact: true })).toBeVisible();
    await expect(page.getByText(`Autor: ${postare.author.name}`)).toBeVisible();
    await expect(page.getByText("Publicat pe 1 decembrie 2026")).toBeVisible();
    expect(postare.datePublished).toBe("2026-12-01T10:00:00.000Z");
  } finally {
    await db.articol.delete({ where: { id: articol.id } });
    await db.autor.delete({ where: { id: autor.id } });
    await db.produs.deleteMany({ where: { id: { in: [mare.id, mic.id] } } });
    await invalideaza(baseURL!);
  }
});

test("pagina 404 duce mai departe: categorii și căutare", async ({ page }) => {
  for (const cale of ["/adresa-care-nu-exista", "/produs/produs-care-nu-exista"]) {
    await page.goto(cale);
    for (const categorie of ["Apă în bidoane de 9 litri", "Apă în sticle mici", "Pachete de apă"]) {
      // în conținut: subsolul are și el legăturile categoriilor
      await expect(page.getByRole("main").getByRole("link", { name: new RegExp(categorie) })).toBeVisible();
    }
    await page.getByRole("searchbox", { name: "Caută în magazin" }).fill("9 litri");
    await page.getByRole("button", { name: "Caută" }).click();
    await expect(page).toHaveURL(/\/cautare\?q=9\+litri$/);
    await expect(page.getByRole("heading", { name: "Rezultate pentru „9 litri”" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Produs de test, 9 litri", exact: true })).toBeVisible();
  }
});

test("căutarea ignoră diacriticele și spune când nu găsește nimic", async ({ page }) => {
  await page.goto("/cautare?q=oferta");
  await expect(page.getByRole("main").getByRole("link", { name: "Ofertă de test" })).toBeVisible();
  await page.goto("/cautare?q=xyzzy");
  await expect(page.getByRole("heading", { name: "Nimic pentru „xyzzy”" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: /Pachete de apă/ })).toBeVisible();
});

test("panoul refuză un titlu pentru Google deja folosit", async ({ page }) => {
  const id = sufix();
  const titlu = `Titlu folosit o singură dată ${id}`;
  const existenta = await db.categorieBlog.create({
    data: { slug: `seo-a-${id}`, nume: `Prima ${id}`, introducere: "test", seo: { titlu }, esteTest: true },
  });
  try {
    await intraCa(page, "editor");
    await page.goto("/panou/categorii-articole/nou");
    await page.getByLabel("Nume", { exact: false }).first().fill(`A doua ${id}`);
    await page.getByLabel("Introducere", { exact: false }).first().fill("test");
    await page.getByLabel("Titlu în Google").fill(titlu.toUpperCase());
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await expect(page.getByText("Textul este deja folosit la altă pagină. Scrie unul diferit.").first()).toBeVisible();
    expect(await db.categorieBlog.count({ where: { nume: `A doua ${id}` } })).toBe(0);
  } finally {
    await db.categorieBlog.delete({ where: { id: existenta.id } });
  }
});

test("volumul și numărul de bucăți rămân în titlu și descriere, oricât de lung ar fi numele", () => {
  const lung = "Apă potabilă de masă necarbogazoasă în sticlă reciclabilă pentru acasă";
  const produs = (nume: string, volumMl: number, unitati = 1) =>
    textProdus({ nume, volumMl, unitati, pret: 5000, rezumat: "" }, ro);
  const cazuri = [
    // când numele încape întreg, volumul rămâne scris cum e în el
    [produs(`${lung} 0,5 litri`, 500), /0,5 (L|litri)/],
    [produs(`${lung} 1,5 litri`, 1500), /1,5 (L|litri)/],
    [produs(`${lung} 1,5 litri`, 1500, 6), /6 × 1,5 L|1,5 litri, pachet de 6/],
    [produs("Apă plată 0,5 L", 500), "0,5 L"],
    [produs("Apă plată 0,5 L", 500, 12), "pachet de 12"],
    [produs("Apă plată", 500, 12), "12 × 0,5 L"],
    [produs(`${lung} ${"și pentru birou ".repeat(8)}`, 19000), "19 L"],
  ] as const;
  for (const [text, cantitatea] of cazuri) {
    expect(text.titlu).toMatch(cantitatea);
    expect(text.titlu.length).toBeLessThanOrEqual(60);
    expect(text.descriere).toMatch(cantitatea);
    expect(text.descriere.length).toBeLessThanOrEqual(160);
  }
  expect(new Set(cazuri.map(([text]) => text.titlu)).size).toBe(cazuri.length);
  expect(new Set(cazuri.map(([text]) => text.descriere)).size).toBe(cazuri.length);
  // numele care spune deja tot nu primește nimic în plus
  expect(produs("Apă 12 × 0,5 L", 500, 12).titlu).toMatch(/^Apă 12 × 0,5 L: /);
  expect(produs("Bidon 19 litri", 19000).titlu).not.toContain("19 L");
});

test("titlurile se compară literal: parantezele și semnele nu sunt expresii regulate", async ({ page, request, baseURL }) => {
  const id = sufix();
  const titlu = `Apă (9 L) + livrare? [nou] 2.5 ${id}`;
  const existenta = await db.categorieBlog.create({
    data: { slug: `seo-b-${id}`, nume: `Semne ${id}`, introducere: "test", seo: { titlu }, esteTest: true },
  });
  const adauga = async (nume: string, titluNou: string) => {
    await page.goto("/panou/categorii-articole/nou");
    await page.getByLabel("Nume", { exact: false }).first().fill(nume);
    await page.getByLabel("Introducere", { exact: false }).first().fill(`Introducerea pentru ${nume}.`);
    await page.getByLabel("Titlu în Google").fill(titluNou);
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
  };
  const refuzata = async (nume: string, titluNou: string, pagina: string) => {
    await adauga(nume, titluNou);
    await expect(page.getByText(new RegExp(`Pagina: ${pagina}`)).first()).toBeVisible();
    expect(await db.categorieBlog.count({ where: { nume } })).toBe(0);
  };
  const salvata = async (nume: string, titluNou: string) => {
    await adauga(nume, titluNou);
    await expect(page).toHaveURL(/\/panou\/categorii-articole\/[0-9a-f]{24}$/);
  };
  try {
    await intraCa(page, "editor");
    // același text, cu alte majuscule
    await refuzata(`Dublură ${id}`, titlu.toUpperCase(), `/blog/categorie/seo-b-${id}`);
    // texte care ca expresii regulate ar fi stricat salvarea sau s-ar fi confundat
    await salvata(`Deschisă ${id}`, `Apă [ofertă ${id}`);
    await salvata(`Punct ${id}`, `Apă (9 L) + livrare? [nou] 2x5 ${id}`);
    // titlul compus al unui produs și cel implicit al unei pagini fixe
    const html = await (await request.get("/produs/produs-de-test-9-litri")).text();
    await refuzata(`Ca produsul ${id}`, html.match(/<title>(.*?)<\/title>/)![1], "/produs/produs-de-test-9-litri");
    const produse = await (await request.get("/produse")).text();
    await refuzata(`Ca produsele ${id}`, produse.match(/<title>(.*?)<\/title>/)![1], "/produse");
  } finally {
    await db.categorieBlog.deleteMany({ where: { OR: [{ nume: { endsWith: id } }, { id: existenta.id }] } });
    await invalideaza(baseURL!);
  }
});

test("panoul arată titlul compus și refuză un produs care l-ar dubla", async ({ page, request }) => {
  const produs = await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" } });
  const html = await (await request.get("/produs/produs-de-test-9-litri")).text();
  const titlu = html.match(/<title>(.*?)<\/title>/)![1];
  await intraCa(page, "admin");
  await page.goto(`/panou/produse/${produs.id}`);
  await expect(page.getByText(titlu, { exact: true })).toBeVisible();

  const id = sufix();
  const geaman = await db.produs.create({
    data: {
      slug: `seo-g-${id}`,
      sku: `SEOG-${id}`,
      nume: `Geamăn ${id}`,
      rezumat: produs.rezumat,
      descriere: "test",
      categorieId: produs.categorieId,
      volumMl: produs.volumMl,
      pret: produs.pret,
      publicat: true,
      esteTest: true,
    },
  });
  try {
    await page.goto(`/panou/produse/${geaman.id}`);
    await page.getByLabel("Nume", { exact: false }).first().fill(produs.nume);
    await expect(page.getByText(titlu, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Salvează", exact: true }).click();
    await expect(page.getByText(/Titlul compus automat ar fi același ca la pagina \/produs\/produs-de-test-9-litri/)).toBeVisible();
    expect((await db.produs.findUniqueOrThrow({ where: { id: geaman.id } })).nume).toBe(`Geamăn ${id}`);
  } finally {
    await db.produs.delete({ where: { id: geaman.id } });
  }
});

test("titlul și descrierea unei pagini de listare se scriu din panou", async ({ page, request, baseURL }) => {
  const id = sufix();
  const titlu = `Produse din panou ${id}`;
  await db.paginaStatica.deleteMany({ where: { slug: "produse" } });
  try {
    await intraCa(page, "editor");
    await page.goto("/panou/pagini/nou");
    await page.getByLabel("Care pagină", { exact: false }).selectOption("produse");
    await expect(page.getByLabel("Textul paginii", { exact: false })).toBeHidden();
    await page.getByLabel("Titlu în Google").fill(titlu);
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await expect(page).toHaveURL(/\/panou\/pagini\/[0-9a-f]{24}$/);
    expect(await (await request.get("/produse")).text()).toContain(`<title>${titlu}</title>`);
  } finally {
    await db.paginaStatica.deleteMany({ where: { slug: "produse" } });
    await invalideaza(baseURL!);
  }
});

test("fără JavaScript: rezultatele căutării și pagina 404 a unui slug se văd întregi", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/cautare?q=9+litri");
  await expect(page.getByRole("heading", { name: "Rezultate pentru „9 litri”" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Produs de test, 9 litri", exact: true })).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveValue("9 litri");
  // semnele din șabloanele de înlocuire apar ca atare
  await page.goto(`/cautare?q=${encodeURIComponent("$& xyzzy")}`);
  await expect(page.getByRole("heading", { name: "Nimic pentru „$& xyzzy”" })).toBeVisible();

  for (const cale of ["/produs/nu-exista", "/produse/nu-exista", "/oferte/nu-exista", "/blog/nu-exista", "/blog/categorie/nu-exista"]) {
    const raspuns = await page.goto(cale);
    expect(raspuns?.status(), cale).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Pagina nu a fost găsită" }), cale).toBeVisible();
  }
  await context.close();
});

test("scriptul de verificare cere noindex în test și lipsa lui în producție", async ({ baseURL }) => {
  const rulare = spawnSync(process.execPath, ["scripts/check-seo.mts", baseURL!, "--productie"], {
    encoding: "utf8",
    timeout: 120_000,
  });
  expect(rulare.status).toBe(1);
  expect(rulare.stderr).toContain("X-Robots-Tag: noindex, nofollow");
});

test("scriptul de verificare trece pe toate rutele indexabile", async ({ baseURL }) => {
  await invalideaza(baseURL!);
  const rulare = spawnSync(process.execPath, ["scripts/check-seo.mts", baseURL!], { encoding: "utf8", timeout: 120_000 });
  expect(rulare.stderr).not.toContain("probleme");
  expect(rulare.status, rulare.stdout + rulare.stderr).toBe(0);
});
