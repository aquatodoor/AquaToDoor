/** Lista de produse și categoriile: filtre fără adrese noi, cu și fără JavaScript. */
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { intraCa } from "./ajutor-panou";
import { envTest } from "./mediu-test";

const vizibile = (page: Page) => page.locator("main li[data-produs]:visible");
const atribute = (page: Page, nume: string) => vizibile(page).evaluateAll((li, nume) => li.map((e) => e.getAttribute(nume)!), nume);

/** Prețurile în ordinea în care se văd pe ecran, nu în cea din HTML. */
const preturiVazute = async (page: Page) =>
  (
    await vizibile(page).evaluateAll((li) =>
      li.map((e) => ({
        y: Math.round(e.getBoundingClientRect().y),
        x: e.getBoundingClientRect().x,
        pret: Number(e.querySelector("h3")!.closest("article")!.querySelector(".text-3xl")!.textContent!.replace(/[^\d,]/g, "").replace(",", ".")),
      })),
    )
  )
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((p) => p.pret);

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? "cu JavaScript" : "fără JavaScript", () => {
    test.use({ javaScriptEnabled, viewport: { width: 1280, height: 900 } });

    test("filtrele și sortarea schimbă lista, nu adresa", async ({ page }) => {
      await page.goto("/produse", { waitUntil: javaScriptEnabled ? "networkidle" : "load" });
      const toate = await vizibile(page).count();
      const volum = page.getByRole("group", { name: "Volum" });

      await volum.getByText("9 L", { exact: true }).click();
      expect(new Set(await atribute(page, "data-volum"))).toEqual(new Set(["9000"]));

      await volum.getByText("0,5 L", { exact: true }).click();
      await page.getByText("Numai cu reducere").click();
      await expect(page.getByText("Niciun produs cu aceste filtre")).toBeVisible();
      await expect(vizibile(page)).toHaveCount(0);

      await page.getByRole("button", { name: "Șterge filtrele" }).first().click();
      await expect(vizibile(page)).toHaveCount(toate);
      await expect(page.getByText("Niciun produs cu aceste filtre")).toBeHidden();

      const ordine = page.getByRole("group", { name: "Ordinea" });
      await ordine.getByText("Preț mare").click();
      // cele epuizate stau la sfârșit; în datele de test toate sunt în stoc
      const scumpe = await preturiVazute(page);
      expect(scumpe).toEqual([...scumpe].sort((a, b) => b - a));
      await ordine.getByText("Preț mic").click();
      const ieftine = await preturiVazute(page);
      expect(ieftine).toEqual([...ieftine].sort((a, b) => a - b));

      expect(new URL(page.url()).search).toBe("");
    });
  });
}

test("filtrele nu fac adrese de indexat", async ({ page }) => {
  await page.goto("/produse?volum=9000&sortare=ieftine");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://apapotabila.md/produse");
  expect(await page.locator('main a[href*="?"]').count()).toBe(0);
});

test("pe telefon filtrele stau într-un panou, iar lista se schimbă după ele", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/produse", { waitUntil: "networkidle" });
  const volum = page.getByRole("group", { name: "Volum" });
  await expect(volum).toBeHidden();
  await page.getByRole("button", { name: "Filtre și sortare" }).click();
  await volum.getByText("9 L", { exact: true }).click();
  await page.getByRole("button", { name: "Vezi produsele" }).click();
  await expect(volum).toBeHidden();
  expect(new Set(await atribute(page, "data-volum"))).toEqual(new Set(["9000"]));
  await expect(page.getByRole("button", { name: /Filtre și sortare/ })).toContainText("1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("dublura cu un produs ascuns spune că pagina lui este ascunsă", async ({ page }) => {
  const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
  const nr = Date.now().toString(36);
  const nume = `Apa ascunsa ${nr}`;
  const categorie = await db.categorie.findFirstOrThrow({ where: { slug: "apa-9-litri" } });
  const ascuns = await db.produs.create({
    data: {
      slug: `ascuns-${nr}`,
      sku: `ASC-${nr}`,
      nume,
      rezumat: "Test.",
      descriere: "Test.",
      categorieId: categorie.id,
      volumMl: 9000,
      pret: 5000,
      publicat: false,
      esteTest: true,
    },
  });
  try {
    await intraCa(page, "admin");
    await page.goto("/panou/produse/nou");
    await page.getByLabel("Nume", { exact: false }).first().fill(nume);
    await page.getByLabel("Categorie").selectOption({ label: categorie.nume });
    await page.getByLabel("Volumul unei sticle").fill("9000");
    await page.getByLabel("Preț (lei)").fill("50");
    await page.getByLabel("Rezumat").fill("Test.");
    await page.getByLabel("Descriere", { exact: false }).first().fill("Test.");
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await expect(page.getByText(`/produs/ascuns-${nr} (pagină ascunsă`).first()).toBeVisible();
  } finally {
    await db.produs.delete({ where: { id: ascuns.id } });
    await db.$disconnect();
  }
});
