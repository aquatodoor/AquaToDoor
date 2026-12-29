/**
 * Analiza: nimic fără acord, o comandă apare în evenimente o singură dată, fără
 * date personale, iar raportul din panou o numără. `gtag.js` e înlocuit cu un
 * fișier gol: evenimentele se citesc din `dataLayer` și nu pleacă nicăieri.
 */
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";
import { atribuireDin, curataAdresa } from "../lib/analiza/adresa";
import { hidratat, intraCa } from "./ajutor-panou";
import { envTest } from "./mediu-test";

test.use({ storageState: { cookies: [], origins: [] } });

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
const nr = `${Date.now().toString(36)}-${randomUUID().slice(0, 4)}`;
const telefon = `069${String(Date.now()).slice(-6)}`;
const slug = `analiza-${nr}`;

test.afterAll(async () => {
  await db.comanda.deleteMany({ where: { telefon: `+373${telefon.slice(1)}` } });
  await db.client.deleteMany({ where: { telefon: `+373${telefon.slice(1)}` } });
  await db.produs.updateMany({ where: { slug }, data: { publicat: false } });
  await db.$disconnect();
});

/** Cererile spre Google, toate răspunse local. */
async function faraGoogle(page: Page) {
  const cereri: string[] = [];
  await page.route(/googletagmanager\.com|google-analytics\.com/, (r) => {
    cereri.push(r.request().url());
    return r.fulfill({ contentType: "text/javascript", body: "" });
  });
  return cereri;
}

type Intrare = [string, string, Record<string, unknown>?];
const coada = (page: Page) =>
  page.evaluate(() => ((window as unknown as { dataLayer?: IArguments[] }).dataLayer ?? []).map((a) => Array.from(a)) as unknown as Intrare[]);
const evenimente = async (page: Page, nume: string) => (await coada(page)).filter((c) => c[0] === "event" && c[1] === nume).map((c) => c[2]!);

test("din adresă rămân numai parametrii de campanie, fără date personale", () => {
  expect(curataAdresa("https://apapotabila.md/comanda/confirmare?c=cheie-secreta&utm_source=fb&q=ion")).toBe(
    "https://apapotabila.md/comanda/confirmare?utm_source=fb",
  );
  expect(curataAdresa("https://apapotabila.md/?utm_source=ion@example.test&utm_term=069123456&utm_campaign=vara-20270601")).toBe(
    "https://apapotabila.md/?utm_campaign=vara-20270601",
  );
  expect(atribuireDin("?utm_term=%2B373%2069%20123%20456")).toBeNull();
  expect(atribuireDin("?utm_source=fb&utm_campaign=vara")).toEqual({ sursa: "fb", mediu: null, campanie: "vara" });
});

test("fără acord nu se încarcă nimic; la retragere se șterg cookie-urile", async ({ page, context }) => {
  const cereri = await faraGoogle(page);
  await page.goto("/?utm_source=fara-acord", { waitUntil: "networkidle" });
  await page.locator("[data-consimtamant]").getByRole("button", { name: "Refuz" }).click();
  expect(await coada(page)).toEqual([]);
  expect(cereri).toEqual([]);
  expect(await page.evaluate(() => sessionStorage.getItem("utm-v1"))).toBeNull();

  await page.getByRole("button", { name: "Alege cookie-urile" }).click();
  await page.locator("[data-consimtamant]").getByRole("button", { name: "Accept" }).click();
  await expect.poll(() => cereri.length).toBe(1);
  expect(cereri[0]).toContain(`id=${envTest.GA4_ID}`);
  await expect.poll(async () => (await evenimente(page, "page_view")).length).toBe(1);
  // cookie-urile pe care le-ar fi pus biblioteca
  await page.evaluate(() => (document.cookie = "_ga=GA1.1.1.1; path=/"));
  await page.evaluate(() => (document.cookie = "_ga_TESTFALS00=GS1; path=/"));

  await page.getByRole("button", { name: "Alege cookie-urile" }).click();
  await page.locator("[data-consimtamant]").getByRole("button", { name: "Refuz" }).click();
  await expect.poll(async () => (await context.cookies()).filter((c) => c.name.startsWith("_ga"))).toEqual([]);
  expect(await page.evaluate((id) => (window as unknown as Record<string, unknown>)[`ga-disable-${id}`], envTest.GA4_ID)).toBe(true);
  expect(await page.evaluate(() => sessionStorage.getItem("utm-v1"))).toBeNull();
});

test("o comandă apare în evenimente o singură dată și în raportul din panou", async ({ page }) => {
  await faraGoogle(page);
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "10.22.0.1" });
  const categorie = await db.categorie.findFirstOrThrow({ where: { slug: "apa-9-litri" } });
  const nume = `Bidon de analiză ${nr}`;
  await db.produs.create({
    data: { slug, sku: slug, nume, rezumat: "test", descriere: `Numai pentru testul analizei ${nr}.`, categorieId: categorie.id, volumMl: 9000, pret: 4000, stoc: 20, publicat: true, esteTest: true, ordine: 900 },
  });
  await page.request.post("/api/invalideaza", { headers: { authorization: `Bearer ${envTest.SECRET_INTERN}` } });

  await page.goto(`/produs/${slug}?utm_source=sursa-${nr}&utm_medium=cpc&utm_campaign=vara&nume=Ion`, { waitUntil: "networkidle" });
  // acordul vine după încărcarea paginii: vizualizarea produsului pleacă atunci
  await page.locator("[data-consimtamant]").getByRole("button", { name: "Accept" }).click();
  await expect.poll(async () => (await evenimente(page, "view_item")).length).toBe(1);

  await page.getByRole("main").getByRole("button", { name: "Adaugă în coș" }).filter({ visible: true }).first().click();
  await expect.poll(async () => (await evenimente(page, "add_to_cart")).length).toBe(1);
  expect((await evenimente(page, "add_to_cart"))[0]).toMatchObject({ currency: "MDL", value: 40, items: [{ item_id: slug, quantity: 1, price: 40 }] });

  // un click pe telefon: numai felul legăturii
  await page.evaluate(() => {
    document.body.insertAdjacentHTML("beforeend", '<a id="tel" href="tel:+37360000000" style="position:fixed;top:0;left:0;z-index:99">sună</a>');
    document.getElementById("tel")!.addEventListener("click", (e) => e.preventDefault());
  });
  await page.locator("#tel").click();
  expect((await evenimente(page, "contact_click"))[0]).toMatchObject({ metoda: "telefon" });
  await page.evaluate(() => document.getElementById("tel")!.remove());

  await page.locator("header [data-cos]").click();
  await page.getByRole("dialog", { name: "Coșul tău" }).getByRole("link", { name: "Continuă spre comandă" }).click();
  const campNume = page.getByRole("textbox", { name: "Numele tău" });
  await hidratat(campNume);
  await campNume.fill("Client de analiză");
  await page.getByRole("textbox", { name: "Telefon" }).fill(telefon);
  await page.getByRole("combobox", { name: "Localitatea" }).selectOption("Localitate de test");
  await page.getByRole("textbox", { name: "Strada, numărul, apartamentul" }).fill("Strada de analiză 7");
  await expect.poll(async () => (await evenimente(page, "begin_checkout")).length).toBe(1);
  await page.getByRole("button", { name: /^Trimite comanda · / }).click();
  await expect(page).toHaveURL(/confirmare\?c=/);
  const adresa = page.url();

  await expect.poll(async () => (await evenimente(page, "purchase")).length).toBe(1);
  const comanda = await db.comanda.findFirstOrThrow({ where: { telefon: `+373${telefon.slice(1)}` } });
  const [cumparare] = await evenimente(page, "purchase");
  expect(cumparare).toMatchObject({
    transaction_id: String(comanda.numar),
    currency: "MDL",
    value: 40,
    shipping: comanda.costLivrare / 100,
    items: [{ item_id: slug, item_name: nume, quantity: 1, price: 40 }],
  });
  expect(comanda.atribuire).toEqual({ sursa: `sursa-${nr}`, mediu: "cpc", campanie: "vara" });
  expect(await evenimente(page, "begin_checkout")).toHaveLength(1);

  // nimic personal în coadă: nici date din formular, nici cheia din adresa confirmării
  const tot = JSON.stringify(await coada(page));
  for (const interzis of ["Client de analiză", telefon, telefon.slice(1), "Strada de analiză", comanda.cheiePublica, "nume=Ion"]) {
    expect(tot).not.toContain(interzis);
  }

  // reîncărcarea, întoarcerea și deschiderea linkului în altă filă nu repetă comanda
  await page.reload({ waitUntil: "load" });
  await expect.poll(async () => (await evenimente(page, "page_view")).length).toBe(1);
  expect(await evenimente(page, "purchase")).toHaveLength(0);
  await page.goto("/");
  await page.goBack();
  await expect(page.locator("[data-numar]")).toBeVisible();
  expect(await evenimente(page, "purchase")).toHaveLength(0);
  const alta = await page.context().newPage();
  await faraGoogle(alta);
  await alta.goto(adresa);
  await expect.poll(async () => (await evenimente(alta, "page_view")).length).toBe(1);
  expect(await evenimente(alta, "purchase")).toHaveLength(0);
  await alta.close();

  await intraCa(page, "operator");
  await page.goto("/panou/raport?zile=7&teste=1");
  await expect(page.locator("[data-produse] li", { hasText: nume })).toContainText("1 buc.");
  await expect(page.locator("[data-surse] li", { hasText: `sursa-${nr} / cpc / vara` })).toContainText("Comenzi: 1");
  for (const latime of [360, 1440]) {
    await page.setViewportSize({ width: latime, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await expect(page.locator("[data-cifre]")).toBeVisible();
    if (process.env.CAPTURI) {
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${process.env.CAPTURI}/raport-${latime}.png` });
    }
  }
});

test("o comandă într-un click e raportată ca cerere", async ({ page }) => {
  await faraGoogle(page);
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "10.22.0.2" });
  const produs = await db.produs.findFirstOrThrow({ where: { publicat: true, stoc: { gt: 0 } } });
  await page.goto(`/produs/${produs.slug}`, { waitUntil: "networkidle" });
  await page.locator("[data-consimtamant]").getByRole("button", { name: "Accept" }).click();
  await page.getByText("Comandă într-un click", { exact: true }).click();
  const formular = page.locator("details[open] form");
  await hidratat(formular.locator("input[name=nume]"));
  await formular.locator("input[name=nume]").fill("Client de cerere");
  await formular.locator("input[name=telefon]").fill(telefon);
  await formular.locator("button[type=submit]").click();
  await expect.poll(async () => (await evenimente(page, "generate_lead")).length).toBe(1);
  expect((await evenimente(page, "generate_lead"))[0]).toMatchObject({ tip: "comanda_click" });
  expect(JSON.stringify(await coada(page))).not.toContain("Client de cerere");
  await db.mesajContact.deleteMany({ where: { nume: "Client de cerere" } });
});
