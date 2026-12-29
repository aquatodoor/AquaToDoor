/**
 * Coșul și comanda: de la produs până în panou, apoi ce se întâmplă când cineva
 * trimite date falsificate, de două ori, peste stoc sau de prea multe ori.
 * Testele își fac produsele lor și șterg comenzile la sfârșit.
 */
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { expect, test, type Page, type Request } from "@playwright/test";
import { valideazaComanda } from "../lib/comenzi/formular";
import { emailValid, zileDeLivrare } from "../lib/comenzi/reguli";
import { emailConfigurat } from "../lib/email/configurat";
import { creeazaComanda, EroareComanda, limiteazaLaStoc, type DateComanda } from "../lib/date/tranzactii";
import { hidratat, intraCa, ziDeLivrare } from "./ajutor-panou";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
const nr = Date.now().toString(36);
/** Numere numai ale acestei rulări: +3736XXXXXXX. */
let urmatorul = Number(String(Date.now()).slice(-5)) * 100;
const telefonNou = () => `0${String(60_000_000 + (urmatorul++ % 9_000_000))}`;
const e164 = (telefon: string) => `+373${telefon.slice(1)}`;
const produseFacute: string[] = [];

test.afterAll(async () => {
  const comenzi = await db.comanda.findMany({ where: { linii: { some: { produsId: { in: produseFacute } } } } });
  await db.comanda.deleteMany({ where: { id: { in: comenzi.map((c) => c.id) } } });
  await db.client.deleteMany({ where: { telefon: { in: comenzi.map((c) => c.telefon) } } });
  await db.produs.updateMany({ where: { id: { in: produseFacute } }, data: { publicat: false } });
  await db.$disconnect();
});

async function produs(stoc: number, pret = 4000, extra: { garantie?: number } = {}) {
  const categorie = await db.categorie.findFirstOrThrow({ where: { slug: "apa-9-litri" } });
  const id = `${nr}-${randomUUID().slice(0, 6)}`;
  const creat = await db.produs.create({
    data: {
      slug: `cos-${id}`,
      sku: `COS-${id}`,
      nume: `Bidon de probă ${id}`,
      rezumat: "test",
      descriere: `Numai pentru testul coșului ${id}.`,
      categorieId: categorie.id,
      volumMl: 9000,
      pret,
      stoc,
      publicat: true,
      esteTest: true,
      ordine: 900,
      ...extra,
    },
  });
  produseFacute.push(creat.id);
  return creat;
}

const cosSalvat = (page: Page, linii: { slug: string; cantitate: number }[]) =>
  page.addInitScript((l) => {
    if (!sessionStorage.getItem("pus")) localStorage.setItem("cos-v1", JSON.stringify({ linii: l, total: 0 }));
    sessionStorage.setItem("pus", "1");
  }, linii);

/** Fiecare test vine „de la altă adresă”, ca limitele să nu se amestece. */
const deLaAdresa = (page: Page, adresa: string) => page.setExtraHTTPHeaders({ "x-forwarded-for": adresa });

async function completeaza(page: Page, telefon: string) {
  // după rol: pagina de dinainte, ținută ascunsă de Next.js, are și ea un „Numele tău”
  const nume = page.getByRole("textbox", { name: "Numele tău" });
  await hidratat(nume);
  await nume.fill("Client <b>de probă</b>");
  await page.getByRole("textbox", { name: "Telefon" }).fill(telefon);
  await page.getByRole("combobox", { name: "Localitatea" }).selectOption("Localitate de test");
  await page.getByRole("textbox", { name: "Strada, numărul, apartamentul" }).fill("Strada de test 7, ap. 3");
  await expect(page.locator("input[name=data]").first()).toBeChecked();
}

const butonTrimite = (page: Page) => page.getByRole("button", { name: /^Trimite comanda · / });
const eActiune = (r: Request) => r.method() === "POST" && Boolean(r.headers()["next-action"]) && (r.postData() ?? "").includes('"cheie"');

const comenziCu = (telefon: string) => db.comanda.findMany({ where: { telefon: e164(telefon) } });
const stoc = async (id: string) => (await db.produs.findUniqueOrThrow({ where: { id } })).stoc;

async function mesaje(fel: "email" | "telegram", contine: string) {
  const dosar = join(process.cwd(), envTest.DOSAR_MESAJE, fel);
  const nume = await readdir(dosar).catch(() => [] as string[]);
  const toate = await Promise.all(nume.filter((n) => !n.endsWith(".html")).map((n) => readFile(join(dosar, n), "utf8")));
  return toate.filter((m) => m.includes(contine));
}

test.describe("de la produs până în panou", () => {
  for (const [latime, inaltime] of [
    [360, 740],
    [1440, 900],
  ]) {
    test(`comandă completă la ${latime} px`, async ({ page }) => {
      await page.setViewportSize({ width: latime, height: inaltime });
      await deLaAdresa(page, `10.1.0.${latime % 250}`);
      const p = await produs(20, 4000, { garantie: 1500 });
      const telefon = telefonNou();
      await page.request.post("/api/invalideaza", { headers: { authorization: `Bearer ${envTest.SECRET_INTERN}` } });

      await page.goto(`/produs/${p.slug}`, { waitUntil: "networkidle" });
      await page.getByRole("main").getByRole("button", { name: "Adaugă în coș" }).filter({ visible: true }).first().click();
      await expect(page.getByText("Total în coș: 55 lei.")).toBeVisible();

      // cu produse în coș, legătura deschide sertarul în loc să schimbe pagina
      const spreCos = latime < 1024 ? page.locator("[data-bara-jos] a[data-deschide-cos]") : page.locator("header [data-cos]");
      await spreCos.click();
      const sertar = page.getByRole("dialog", { name: "Coșul tău" });
      await expect(sertar).toBeVisible();
      await expect(page).toHaveURL(`/produs/${p.slug}`);
      await expect(sertar.getByText("Garanție ambalaj returnabil")).toBeVisible();
      await expect(sertar.locator("[data-total]")).toHaveText("55 lei");
      await expect(sertar.locator("[data-recomandare]")).toBeVisible();
      await sertar.getByRole("button", { name: "Crește cantitatea" }).click();
      await expect(sertar.locator("[data-total]")).toHaveText("110 lei");
      await sertar.getByRole("link", { name: "Continuă spre comandă" }).click();
      await expect(page).toHaveURL("/comanda");

      await completeaza(page, telefon);
      // 2 × 40 lei + 2 × 15 lei garanție + 30 lei livrare
      await expect(butonTrimite(page)).toHaveText("Trimite comanda · 140 lei");
      await butonTrimite(page).click();

      await expect(page).toHaveURL(/\/comanda\/confirmare\?c=[\w-]{32}$/);
      const [comanda, ...altele] = await comenziCu(telefon);
      expect(altele).toHaveLength(0);
      await expect(page.locator("[data-numar]")).toHaveText(`Comanda nr. ${comanda.numar} a fost primită`);
      await expect(page.getByRole("main").locator("[data-total]")).toHaveText("140 lei");
      // adresa completă și numele nu se arată pe pagina cu cheie
      await expect(page.getByRole("main")).not.toContainText("Strada de test 7");
      await expect(page.locator("header:visible [data-cos]")).toContainText("total 0 lei");
      expect(comanda).toMatchObject({ total: 14_000, subtotal: 8000, garantii: 3000, costLivrare: 3000, stare: "NOUA", metodaPlata: "NUMERAR_LA_LIVRARE", esteTest: true, firma: null });
      expect(comanda.adresa).toMatchObject({ localitate: "Localitate de test", strada: "Strada de test 7, ap. 3" });
      expect(await stoc(p.id)).toBe(18);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

      // notificările, scrise local; ce a scris clientul nu devine HTML
      await expect.poll(async () => (await mesaje("email", `Comandă nouă nr. ${comanda.numar},`)).length).toBe(1);
      await expect.poll(async () => (await mesaje("telegram", `Comandă nouă nr. ${comanda.numar},`)).length).toBe(1);
      const dosar = join(process.cwd(), envTest.DOSAR_MESAJE, "email");
      const html = await Promise.all((await readdir(dosar)).filter((n) => n.endsWith(".html")).map((n) => readFile(join(dosar, n), "utf8")));
      const anunt = html.find((h) => h.includes(`Comandă nouă nr. ${comanda.numar},`))!;
      expect(anunt).toContain("Client &#60;b&#62;de probă&#60;/b&#62;");
      expect(anunt).not.toContain("<b>de probă");

      // în panou
      await deLaAdresa(page, "10.1.9.9");
      await intraCa(page, "operator");
      await page.goto(`/panou/comenzi/${comanda.id}`);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(String(comanda.numar));
      await expect(page.getByText("Strada de test 7, ap. 3")).toBeVisible();
      await expect(page.getByText("140 lei").first()).toBeVisible();
    });
  }

  test("firma dă IDNO, primește factură și poate plăti prin transfer", async ({ page }) => {
    await deLaAdresa(page, "10.1.2.1");
    const p = await produs(20);
    const telefon = telefonNou();
    await cosSalvat(page, [{ slug: p.slug, cantitate: 3 }]);
    await page.goto("/comanda", { waitUntil: "networkidle" });
    await completeaza(page, telefon);
    await expect(page.getByLabel("Transfer pe baza facturii")).toHaveCount(0);
    await page.getByLabel("Companie").check();
    await page.getByLabel("Denumirea firmei").fill("Firma de probă SRL");
    await page.getByLabel("IDNO").fill("123");
    await page.getByLabel("Transfer pe baza facturii").check();
    await butonTrimite(page).click();
    await expect(page.getByText("IDNO are 13 cifre.")).toBeVisible();
    await expect(page.getByText("Scrie adresa de email pentru factură.")).toBeVisible();
    await expect(page.getByLabel("IDNO")).toBeFocused();
    expect(await comenziCu(telefon)).toHaveLength(0);

    await page.getByLabel("IDNO").fill("1234567890123");
    await page.getByLabel("Email").fill(`firma-${nr}@example.test`);
    await butonTrimite(page).click();
    await expect(page).toHaveURL(/confirmare/);
    const [comanda] = await comenziCu(telefon);
    expect(comanda).toMatchObject({ metodaPlata: "TRANSFER", firma: { denumire: "Firma de probă SRL", idno: "1234567890123", companieId: null } });
    // clientul primește confirmarea, fără numele și adresa scrise de el
    await expect.poll(async () => (await mesaje("email", `firma-${nr}@example.test`)).length).toBeGreaterThan(0);
    const [client] = (await mesaje("email", `"catre": "firma-${nr}@example.test"`)).map((m) => JSON.parse(m) as { text: string });
    expect(client.text).toContain(`/comanda/confirmare?c=${comanda.cheiePublica}`);
    expect(client.text).not.toContain("Strada de test");
    expect(client.text).not.toContain("Client");

    // emailul configurat se anunță, dar nu pe o comandă anulată
    const anunt = page.getByText("Îți trimitem detaliile și pe email.");
    await expect(anunt).toBeVisible();
    await db.comanda.update({ where: { id: comanda.id }, data: { stare: "ANULATA" } });
    await page.reload();
    await expect(page.locator("[data-numar]")).toBeVisible();
    await expect(anunt).toHaveCount(0);
  });

  test("erorile din browser dispar când nu mai sunt adevărate", async ({ page }) => {
    await deLaAdresa(page, "10.1.6.1");
    const p = await produs(5);
    await cosSalvat(page, [{ slug: p.slug, cantitate: 1 }]);
    await page.goto("/comanda", { waitUntil: "networkidle" });
    const localitate = page.getByRole("combobox", { name: "Localitatea" });
    await hidratat(localitate);
    const trimite = page.getByRole("button", { name: /^Trimite comanda/ });

    // trimis gol, apoi aleasă localitatea: ziua și intervalul vin bifate, fără erori
    await localitate.selectOption("");
    await trimite.click();
    await expect(page.getByText("Scrie numele.")).toBeVisible();
    await localitate.selectOption("Localitate de test");
    await expect(page.locator("input[name=data]").first()).toBeChecked();
    await expect(page.locator("input[name=interval]").first()).toBeChecked();
    await expect(page.getByText("Alege ziua livrării.")).toHaveCount(0);
    await expect(page.getByText("Alege intervalul orar.")).toHaveCount(0);

    // trimis ca firmă fără datele ei, apoi înapoi la persoană fizică
    await completeaza(page, telefonNou());
    await page.getByLabel("Companie").check();
    await trimite.click();
    await expect(page.getByText("Scrie adresa de email pentru factură.")).toBeVisible();
    await expect(page.getByText("Verifică câmpurile marcate.")).toBeVisible();
    await page.getByLabel("Persoană fizică").check();
    await expect(page.getByText("Scrie adresa de email pentru factură.")).toHaveCount(0);
    await expect(page.getByText("Verifică câmpurile marcate.")).toHaveCount(0);
    await expect(page.getByLabel("Email")).not.toHaveAttribute("aria-invalid", "true");
  });

  test("cererile falsificate sunt refuzate, iar o trimitere repetată nu face a doua comandă", async ({ page }) => {
    await deLaAdresa(page, "10.1.3.1");
    const p = await produs(50);
    const telefon = telefonNou();
    await cosSalvat(page, [{ slug: p.slug, cantitate: 2 }]);
    await page.goto("/comanda", { waitUntil: "networkidle" });
    await completeaza(page, telefon);

    // totalul modificat pe drum: serverul îl socotește singur și refuză
    let schimbare: (corp: string) => string = (corp) => corp.replace(/"total":\d+/, '"total":100');
    let ultima: Request | null = null;
    await page.route("**/comanda", async (ruta) => {
      const cerere = ruta.request();
      if (!eActiune(cerere)) return ruta.continue();
      ultima = cerere;
      await ruta.continue({ postData: schimbare(cerere.postData()!) });
    });
    await butonTrimite(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "Prețul s-a schimbat" })).toBeVisible();
    expect(await comenziCu(telefon)).toHaveLength(0);

    // 40 de rânduri cu același produs, câte 999
    schimbare = (corp) => corp.replace(/"linii":\[[^\]]*\]/, `"linii":${JSON.stringify(Array(40).fill({ slug: p.slug, cantitate: 999 }))}`);
    await butonTrimite(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "cel mult 200 bucăți" })).toBeVisible();
    expect(await comenziCu(telefon)).toHaveLength(0);
    expect(await stoc(p.id)).toBe(50);

    // plată care nu există la persoane fizice
    schimbare = (corp) => corp.replace(/"plata":"[A-Z_]+"/, '"plata":"CARD_ONLINE"');
    await butonTrimite(page).click();
    await expect(page.getByText("Alege cum plătești.").first()).toBeVisible();
    expect(await comenziCu(telefon)).toHaveLength(0);

    // dublu clic
    await page.getByLabel("Numerar la livrare").check();
    schimbare = (corp) => corp;
    await butonTrimite(page).dblclick();
    await expect(page).toHaveURL(/confirmare/);
    const cheiePublica = new URL(page.url()).searchParams.get("c")!;
    expect(await comenziCu(telefon)).toHaveLength(1);

    // aceeași cerere retrimisă de șapte ori: aceeași comandă, apoi limita pe telefon
    const { "content-length": _, ...antete } = await ultima!.allHeaders();
    void _;
    const corp = ultima!.postData()!;
    const retrimite = async (date: string) =>
      (await page.request.post(ultima!.url(), { headers: Object.fromEntries(Object.entries(antete).filter(([k]) => !k.startsWith(":"))), data: date })).text();
    expect(await retrimite(corp)).toContain(cheiePublica);
    // cu altă cheie, aceeași comandă este o dublură
    expect(await retrimite(corp.replace(/"cheie":"\w+"/, `"cheie":"${randomUUID()}"`))).toContain('"dublura"');
    // cheia altcuiva, cu alt telefon, nu scoate comanda
    const strain = await retrimite(corp.replace(/"telefon":"[^"]+"/, `"telefon":"${telefonNou()}"`));
    expect(strain).not.toContain(cheiePublica);
    let raspuns = "";
    for (let i = 0; i < 8; i++) raspuns = await retrimite(corp);
    expect(raspuns).toContain('"preaMulte"');
    expect(await comenziCu(telefon)).toHaveLength(1);
    expect(await stoc(p.id)).toBe(48);
  });

  test("câmpul-capcană completat nu face comandă", async ({ page }) => {
    await deLaAdresa(page, "10.1.4.1");
    const p = await produs(5);
    const telefon = telefonNou();
    await cosSalvat(page, [{ slug: p.slug, cantitate: 1 }]);
    await page.goto("/comanda", { waitUntil: "networkidle" });
    await completeaza(page, telefon);
    await page.locator("input[name=nu_completa]").fill("https://exemplu.test");
    await butonTrimite(page).click();
    await expect(page.getByRole("alert").filter({ hasText: "Comanda nu s-a trimis" })).toBeVisible();
    expect(await comenziCu(telefon)).toHaveLength(0);
  });

  test("cantitatea din coș se oprește la stoc, iar stocul luat între timp se spune", async ({ page }) => {
    await deLaAdresa(page, "10.1.5.1");
    const p = await produs(3);
    const telefon = telefonNou();
    await cosSalvat(page, [{ slug: p.slug, cantitate: 10 }]);
    await page.goto("/cos", { waitUntil: "networkidle" });
    await expect(page.getByRole("status").filter({ hasText: "Am redus cantitatea la cât avem în stoc" })).toContainText(p.nume);
    await expect(page.getByRole("main").getByRole("textbox", { name: "Cantitate" })).toHaveValue("3");
    await expect(page.getByRole("main").locator("[data-total]")).toHaveText("120 lei");

    await page.getByRole("link", { name: "Continuă spre comandă" }).click();
    await completeaza(page, telefon);
    await expect(butonTrimite(page)).toHaveText("Trimite comanda · 150 lei");
    await db.produs.update({ where: { id: p.id }, data: { stoc: 1 } });
    await butonTrimite(page).click();
    await expect(page.getByRole("alert").filter({ hasText: `Nu mai avem destul din „${p.nume}”` })).toBeVisible();
    await expect(butonTrimite(page)).toHaveText("Trimite comanda · 70 lei");
    expect(await comenziCu(telefon)).toHaveLength(0);
    expect(await stoc(p.id)).toBe(1);

    await page.goto("/cos");
    await page.getByRole("button", { name: `Elimină din coș: ${p.nume}` }).click();
    await expect(page.getByText("Coșul este gol")).toBeVisible();
  });

  test("o cheie de confirmare inventată nu arată nimic", async ({ page }) => {
    for (const cale of ["/comanda/confirmare", `/comanda/confirmare?c=${"a".repeat(32)}`, "/comanda/confirmare?c=1&c=2"]) {
      await page.goto(cale);
      await expect(page.getByText("Comanda nu a fost găsită"), cale).toBeVisible();
      await expect(page.locator("h1")).toHaveCount(1);
    }
  });
});

/* ---------- regulile, fără browser ---------- */

async function date(linii: DateComanda["linii"], telefon = e164(telefonNou())): Promise<DateComanda> {
  const zona = await db.zonaLivrare.findFirstOrThrow({ where: { implicita: true } });
  return {
    linii,
    zonaId: zona.id,
    nume: "Client de test",
    telefon,
    adresa: { localitate: "Localitate de test", strada: "Strada de test 2" },
    livrareData: ziDeLivrare(2),
    livrareInterval: "09:00–18:00",
    metodaPlata: "NUMERAR_LA_LIVRARE",
    cheieIdempotenta: randomUUID(),
    esteTest: true,
  };
}

const cod = (eroare: unknown) => (eroare instanceof EroareComanda ? eroare.cod : String(eroare));
const refuz = (lucru: Promise<unknown>) => lucru.then(() => "creată", cod);

test("comenzi simultane de la același număr: dubluri și neconfirmate", async () => {
  const p = await produs(100);
  const telefon = e164(telefonNou());
  const zona = await db.zonaLivrare.findFirstOrThrow({ where: { implicita: true } });
  const protejata = async (cantitate: number) => ({
    ...(await date([{ produsId: p.id, cantitate }], telefon)),
    protectii: { totalAsteptat: 4000 * cantitate + zona.cost, maximNeconfirmate: 3, dubluraMinute: 10 },
  });

  const aceeasi = await Promise.all(Array.from({ length: 4 }, async () => refuz(creeazaComanda(db, await protejata(1)))));
  expect(aceeasi.filter((r) => r === "creată")).toHaveLength(1);
  expect(aceeasi.filter((r) => r === "dublura")).toHaveLength(3);

  const diferite = await Promise.all([2, 3, 4, 5, 6].map(async (n) => refuz(creeazaComanda(db, await protejata(n)))));
  expect(diferite.filter((r) => r === "creată")).toHaveLength(2);
  expect(diferite.filter((r) => r === "neconfirmate")).toHaveLength(3);
  expect(await db.comanda.count({ where: { telefon } })).toBe(3);
});

test("prețul schimbat și prea multe bucăți dintr-un produs sunt refuzate", async () => {
  const p = await produs(5000);
  const una = await date([{ produsId: p.id, cantitate: 1 }]);
  expect(await refuz(creeazaComanda(db, { ...una, protectii: { totalAsteptat: 1, maximNeconfirmate: 3, dubluraMinute: 10 } }))).toBe("pret");
  const multe = await date(Array(40).fill({ produsId: p.id, cantitate: 999 }));
  expect(await refuz(creeazaComanda(db, multe))).toBe("cantitate");
  expect(await stoc(p.id)).toBe(5000);
});

test("un interval cu locuri numărate nu primește mai multe comenzi", async () => {
  const p = await produs(100);
  const zona = await db.zonaLivrare.create({
    data: {
      nume: `Zonă cu locuri ${nr}`,
      localitati: [`Loc ${nr}`],
      cost: 0,
      termen: "test",
      activa: false,
      esteTest: true,
      intervale: [{ zile: [1, 2, 3, 4, 5, 6, 7], deLa: "09:00", panaLa: "18:00", capacitate: 2 }],
    },
  });
  // zona e inactivă pe site; numai pentru acest test se activează în obiectul dat
  await db.zonaLivrare.update({ where: { id: zona.id }, data: { activa: true } });
  const rezultate = await Promise.all(
    Array.from({ length: 5 }, async () => refuz(creeazaComanda(db, { ...(await date([{ produsId: p.id, cantitate: 1 }])), zonaId: zona.id }))),
  );
  await db.zonaLivrare.delete({ where: { id: zona.id } });
  expect(rezultate.filter((r) => r === "creată")).toHaveLength(2);
  expect(rezultate.filter((r) => r === "intervalPlin")).toHaveLength(3);
  expect(await stoc(p.id)).toBe(98);
});

test("pachetele și produsele lor împart același stoc", () => {
  const bidon = { id: "b", tip: "SIMPLU", componente: [] };
  const pachet = { id: "p", tip: "PACHET", componente: [{ produsId: "b", cantitate: 2 }] };
  const rezultat = limiteazaLaStoc(
    [
      { produs: pachet, cantitate: 2 },
      { produs: bidon, cantitate: 5 },
      { produs: pachet, cantitate: 1 },
    ],
    new Map([["b", 7]]),
  );
  expect(rezultat.map((l) => l.cantitate)).toEqual([2, 3, 0]);
});

test("câmpurile comenzii se verifică la fel peste tot", () => {
  const bun = {
    persoana: "fizica",
    nume: "Ana\u0000  Pop",
    telefon: "069 123 456",
    email: "",
    localitate: "Chișinău",
    strada: "Str. Apei 1",
    data: "2026-03-02",
    interval: "09:00–18:00",
    plata: "NUMERAR_LA_LIVRARE",
    idno: "se ignoră",
  };
  expect(valideazaComanda(bun).date).toMatchObject({ nume: "Ana Pop", telefon: "+37369123456", firma: false, idno: "" });
  expect(Object.keys(valideazaComanda({}).erori!)).toEqual(["nume", "telefon", "localitate", "strada", "data", "interval", "plata"]);
  expect(valideazaComanda({ ...bun, plata: "TRANSFER" }).erori).toEqual({ plata: "plata" });
  expect(valideazaComanda({ ...bun, nume: ["a"], email: "a@b.md,c@d.md" }).erori).toEqual({ nume: "nume", email: "email" });
  expect(emailValid("a@b.md")).toBe(true);
  expect(emailValid("<a@b.md>")).toBe(false);
});

test("fără cheie sau expeditor, emailul nu e socotit configurat", () => {
  const { RESEND_API_KEY, EMAIL_EXPEDITOR } = process.env;
  const cu = (cheie: string, expeditor: string) => {
    Object.assign(process.env, { RESEND_API_KEY: cheie, EMAIL_EXPEDITOR: expeditor });
    return emailConfigurat();
  };
  expect([cu("", ""), cu("k", ""), cu("", "a@b.md"), cu("k", "a@b.md")]).toEqual([false, false, false, true]);
  Object.assign(process.env, { RESEND_API_KEY: RESEND_API_KEY ?? "", EMAIL_EXPEDITOR: EMAIL_EXPEDITOR ?? "" });
});

test("zilele oferite sunt cele în care zona livrează, fără intervalele trecute", () => {
  const zona = { intervale: [{ zile: [1, 3], deLa: "09:00", panaLa: "12:00" }, { zile: [1], deLa: "14:00", panaLa: "18:00" }] };
  // luni, 2 martie 2026, ora 13:00 la Chișinău
  const acum = new Date("2026-03-02T11:00:00Z");
  expect(zileDeLivrare(zona, 3, acum)).toEqual([
    { data: "2026-03-02", intervale: ["14:00–18:00"] },
    { data: "2026-03-04", intervale: ["09:00–12:00"] },
    { data: "2026-03-09", intervale: ["09:00–12:00", "14:00–18:00"] },
  ]);
  expect(zileDeLivrare({ intervale: [] }, 3, acum)).toEqual([]);
});
