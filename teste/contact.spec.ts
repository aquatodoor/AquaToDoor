/** Pagina de contact: validare, trimitere, anunțul către proprietar și apărarea de spam. */
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { punct } from "../lib/contacte";
import { valideazaMesaj } from "../lib/contact/formular";
import { envTest } from "./mediu-test";

const PAGINA = "/contact";
const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

const hidratat = (element: Locator) =>
  expect.poll(() => element.evaluate((e) => Object.keys(e).some((cheie) => cheie.startsWith("__reactProps")))).toBe(true);

async function completeaza(page: Page, valori: { nume: string; contact: string; mesaj: string }) {
  for (const [camp, valoare] of Object.entries(valori)) await page.locator(`#contact-${camp}`).fill(valoare);
}

const trimite = (page: Page) => page.getByRole("button", { name: "Trimite mesajul" }).click();

/** Emailurile sau mesajele Telegram scrise local de server. */
async function scrise(dosar: string) {
  const cale = join(envTest.DOSAR_MESAJE, dosar);
  const fisiere = await readdir(cale).catch(() => []);
  return Promise.all(fisiere.map((f) => readFile(join(cale, f), "utf8")));
}

test("validarea mesajului și coordonatele", () => {
  expect(Object.keys(valideazaMesaj({}).erori!)).toEqual(["nume", "contact", "mesaj"]);
  for (const contact of ["a@b", "12345", "abc"]) {
    expect(valideazaMesaj({ nume: "Ion", contact, mesaj: "Salut" }).erori, contact).toEqual({ contact: "contact" });
  }
  expect(valideazaMesaj({ nume: "Ion", contact: "069 123 456", mesaj: "x".repeat(1001) }).erori).toEqual({ mesaj: "mesaj" });
  expect(valideazaMesaj({ nume: " Ion ", contact: "069 123 456", mesaj: "Unu\r\nDoi" }).date).toEqual({
    nume: "Ion",
    contact: "+37369123456",
    mesaj: "Unu\nDoi",
  });
  expect(valideazaMesaj({ nume: "Ion", contact: "ion@example.test", mesaj: "Salut" }).date!.contact).toBe("ion@example.test");

  expect(punct("47.01, 28.86")).toEqual({ lat: 47.01, lon: 28.86 });
  for (const gresit of ["", "[DE COMPLETAT]", "47.01", "200, 28", "Chișinău"]) expect(punct(gresit), gresit).toBeUndefined();
});

test("mesajul ajunge în bază, pe email și pe Telegram", async ({ page }) => {
  const nume = `Ion Contact ${Date.now()}`;
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  await hidratat(page.locator("#contact-nume"));
  await completeaza(page, { nume, contact: "069 111 222", mesaj: "Rândul unu\nRândul doi" });
  await trimite(page);
  await expect(page.getByRole("main").getByRole("status")).toContainText("Am primit mesajul. Îți răspundem la +37369111222.");
  const scris = await db.mesajContact.findFirstOrThrow({ where: { nume } });
  expect(scris).toMatchObject({ contact: "+37369111222", mesaj: "Rândul unu\nRândul doi", stare: "NOUA", esteTest: false });

  for (const dosar of ["email", "telegram"]) {
    await expect.poll(async () => (await scrise(dosar)).some((m) => m.includes(nume) && m.includes("Rândul doi")), { message: dosar }).toBe(true);
  }
  await db.mesajContact.deleteMany({ where: { nume } });
});

test("câmpul-capcană și limita pe expeditor", async ({ page }) => {
  const nume = `Robot ${Date.now()}`;
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  await hidratat(page.locator("#contact-nume"));
  await completeaza(page, { nume, contact: "069 111 333", mesaj: "Spam" });
  await page.locator('input[name="site_web"]').fill("https://example.test", { force: true });
  await trimite(page);
  await expect(page.getByText("Am primit mesajul.")).toBeVisible();
  expect(await db.mesajContact.count({ where: { nume } })).toBe(0);

  for (let i = 1; i <= 4; i++) {
    await page.goto(PAGINA);
    await hidratat(page.locator("#contact-nume"));
    await completeaza(page, { nume, contact: "limita@example.test", mesaj: `Mesajul ${i}` });
    await trimite(page);
    await expect(page.getByText(i <= 3 ? "Am primit mesajul." : "Prea multe mesaje într-un timp scurt.")).toBeVisible();
  }
  expect(await db.mesajContact.count({ where: { nume } })).toBe(3);
  await db.mesajContact.deleteMany({ where: { nume } });
});

test.describe("fără JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("mesajul se trimite și erorile păstrează ce s-a scris", async ({ page }) => {
    await page.goto(PAGINA);
    const nume = `Fara script ${Date.now()}`;
    await completeaza(page, { nume, contact: "nu", mesaj: "Salut" });
    await trimite(page);
    await expect(page.getByText("Scrie un număr de telefon")).toBeVisible();
    await expect(page.locator("#contact-nume")).toHaveValue(nume);
    await page.locator("#contact-contact").fill("069 111 444");
    await trimite(page);
    await expect(page.getByText("Am primit mesajul. Îți răspundem la +37369111444.")).toBeVisible();
    expect(await db.mesajContact.count({ where: { nume } })).toBe(1);
    await db.mesajContact.deleteMany({ where: { nume } });
  });
});

test("un singur H1, fără revărsare, fără date necompletate și fără cereri spre alte site-uri", async ({ page }) => {
  const straine: string[] = [];
  page.on("request", (cerere) => !/^(http:\/\/localhost|data:|blob:)/.test(cerere.url()) && straine.push(cerere.url()));
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator("h1:visible")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBe(0);
  }
  await expect(page.getByRole("main")).not.toContainText("DE COMPLETAT");
  expect(straine).toEqual([]);
});
