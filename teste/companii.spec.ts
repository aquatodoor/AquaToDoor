/** Pagina pentru companii: calculatorul și cererea de ofertă, până în panou. */
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { costBucati, planAprovizionare } from "../lib/companii/calcul";
import { valideazaCerere } from "../lib/companii/formular";
import { hidratat, intraCa } from "./ajutor-panou";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

const PAGINA = "/pentru-companii";
const complet = { companie: "Firma de test SRL", persoana: "Ana Test", telefon: "069 000 111" };

test("planul ține cont de ce a rămas în stoc", () => {
  const { necesar, comenzi } = planAprovizionare({ angajati: 20, litriPeZi: 1, zile: 5, saptamani: 1, litriBucata: 9 });
  expect(necesar).toBe(100);
  expect(comenzi.map((c) => c.bucati)).toEqual([12, 11, 11, 11]);
  expect(comenzi.map((c) => c.ramas)).toEqual([8, 7, 6, 5]);
  expect(planAprovizionare({ angajati: 9, litriPeZi: 1, zile: 5, saptamani: 2, litriBucata: 9 }).comenzi.map((c) => c.bucati)).toEqual([10, 10]);
  const pret = { totaluri: [50, 100, 120], trepte: [{ deLa: 1, unitar: 50 }, { deLa: 3, unitar: 40 }] };
  expect([0, 2, 3, 10].map((n) => costBucati(pret, n))).toEqual([0, 100, 120, 400]);
});

test("validarea cererii", () => {
  expect(Object.keys(valideazaCerere({}).erori!)).toEqual(["companie", "persoana", "telefon"]);
  const rau = valideazaCerere({ ...complet, idno: "123", email: "a@b", angajati: "0", mesaj: "x".repeat(1001) });
  expect(Object.keys(rau.erori!)).toEqual(["idno", "email", "angajati", "mesaj"]);
  for (const angajati of ["-1", "1.5", "1e3", "100001", "zece"]) {
    expect(valideazaCerere({ ...complet, angajati }).erori, angajati).toEqual({ angajati: "angajati" });
  }
  const { date } = valideazaCerere({
    ...complet,
    companie: "  Firma\u202e   de test \u0000SRL ",
    mesaj: "unu\r\n\r\n\r\n\r\ndoi\u0007",
  });
  expect(date).toEqual({
    companie: "Firma de test SRL",
    persoana: "Ana Test",
    telefon: "+37369000111",
    idno: null,
    email: null,
    angajati: null,
    mesaj: "unu\n\ndoi",
  });
  // ce nu e text (un fișier trimis în locul câmpului) este ca un câmp gol
  expect(valideazaCerere({ companie: {}, persoana: [], telefon: 1 }).erori).toBeTruthy();
});

const formular = (page: Page) => page.locator("#cerere form");

async function completeaza(page: Page, valori: Partial<Record<string, string>>) {
  for (const [nume, valoare] of Object.entries(valori)) await page.locator(`#oferta-${nume}`).fill(valoare!);
}

const trimite = (page: Page) => formular(page).getByRole("button", { name: "Trimite cererea" }).click();

test("calculatorul își arată cifrele și le pune în cerere", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  const rezultat = page.locator("[data-rezultat]");
  await expect(rezultat).toContainText("12 ×");
  const numar = page.locator("#calculator").getByRole("textbox", { name: "Număr de angajați" });
  await hidratat(numar);
  await numar.fill("40");
  await numar.press("Enter");
  // 40 de oameni × 1 L × 5 zile = 200 L, adică 23 de bidoane de 9 L
  await expect(rezultat).toContainText("23 ×");
  await expect(rezultat).toContainText("207 L de apă");

  await page.locator("#oferta-mesaj").fill("Vrem contract.");
  await page.getByRole("link", { name: "Pune calculul în cerere" }).click();
  await page.getByRole("link", { name: "Pune calculul în cerere" }).click();
  await expect(page.locator("#oferta-angajati")).toHaveValue("40");
  const mesaj = await page.locator("#oferta-mesaj").inputValue();
  expect(mesaj.split("\n")).toEqual(["Vrem contract.", expect.stringContaining("Din calculator: 40 angajați, 23 ×")]);
  await expect(page).toHaveURL(`${PAGINA}#cerere`);
  await expect(page.locator("#oferta-companie")).toBeFocused();
});

test("cererea de ofertă ajunge în panou cu starea „nouă”", async ({ page }) => {
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  await hidratat(page.locator("#oferta-companie"));
  const companie = `Firma ${Date.now()} SRL`;

  await trimite(page);
  await expect(page.getByText("Scrie denumirea firmei.")).toBeVisible();
  await expect(page.locator("#oferta-companie")).toBeFocused();

  // o greșeală nu golește formularul
  await completeaza(page, { companie, persoana: "Ana Test", telefon: "12", mesaj: "Rândul unu\nRândul doi", angajati: "35" });
  await trimite(page);
  await expect(page.locator("#oferta-telefon")).toBeFocused();
  await expect(page.locator("#oferta-companie")).toHaveValue(companie);
  await expect(page.locator("#oferta-mesaj")).toHaveValue("Rândul unu\nRândul doi");

  await completeaza(page, { telefon: "069 000 222", idno: "1003600012345", email: "ana@example.test" });
  await trimite(page);
  await expect(page.getByRole("status").filter({ hasText: "Am primit cererea. Te sunăm la +37369000222." })).toBeFocused();

  const [cerere, ...altele] = await db.cerereOferta.findMany({ where: { companie } });
  expect(altele).toEqual([]);
  expect(cerere).toMatchObject({ stare: "NOUA", persoana: "Ana Test", telefon: "+37369000222", angajati: 35, idno: "1003600012345" });

  // aceeași cerere trimisă din nou nu se dublează
  // a doua încărcare nu mai ajunge la „networkidle” (preîncărcările Next.js rămân deschise)
  await page.reload();
  await hidratat(page.locator("#oferta-companie"));
  await completeaza(page, { companie, persoana: "Ana Test", telefon: "069000222", mesaj: "Rândul unu\nRândul doi" });
  await trimite(page);
  await expect(page.getByText("Am primit cererea.")).toBeVisible();
  expect(await db.cerereOferta.count({ where: { companie } })).toBe(1);

  await intraCa(page, "operator");
  await page.goto("/panou/cereri-oferta");
  const rand = page.getByRole("main").getByRole("link", { name: new RegExp(companie) });
  await expect(rand).toBeVisible();
  await expect(page.getByRole("main").locator("li, tr").filter({ hasText: companie }).first()).toContainText("Nouă");
  await rand.click();
  await expect(page.getByRole("main")).toContainText("Rândul unu");
  await expect(page.getByRole("main")).toContainText("1003600012345");
});

test("câmpul-capcană și limita pe număr de telefon", async ({ page }) => {
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  await hidratat(page.locator("#oferta-companie"));
  const companie = `Robot ${Date.now()}`;
  await completeaza(page, { companie, persoana: "Robot", telefon: "069 000 333" });
  await page.locator('#cerere input[name="site_web"]').fill("https://example.test", { force: true });
  await trimite(page);
  await expect(page.getByText("Am primit cererea.")).toBeVisible();
  expect(await db.cerereOferta.count({ where: { companie } })).toBe(0);

  for (let i = 1; i <= 4; i++) {
    await page.goto(PAGINA);
    await hidratat(page.locator("#oferta-companie"));
    await completeaza(page, { companie: `${companie} ${i}`, persoana: "Ion Test", telefon: "069 000 444" });
    await trimite(page);
    await expect(page.getByText(i <= 3 ? "Am primit cererea." : "Prea multe cereri într-un timp scurt.")).toBeVisible();
  }
  expect(await db.cerereOferta.count({ where: { telefon: "+37369000444" } })).toBe(3);
});

test.describe("fără JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("cererea se trimite și erorile păstrează ce s-a scris", async ({ page }) => {
    await page.goto(PAGINA);
    const companie = `Fara script ${Date.now()}`;
    await completeaza(page, { companie, persoana: "Ana Test", telefon: "nu" });
    await trimite(page);
    await expect(page.getByText("Scrie un număr de telefon")).toBeVisible();
    await expect(page.locator("#oferta-companie")).toHaveValue(companie);
    await page.locator("#oferta-telefon").fill("069 000 555");
    await trimite(page);
    await expect(page.getByText("Am primit cererea. Te sunăm la +37369000555.")).toBeVisible();
    expect(await db.cerereOferta.count({ where: { companie, stare: "NOUA" } })).toBe(1);
  });
});

test("pagina nu iese din fereastră și are un singur H1", async ({ page }) => {
  await page.goto(PAGINA);
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator("h1:visible")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBe(0);
  }
});
