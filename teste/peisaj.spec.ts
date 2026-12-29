/** Peisajele: fotografia din HTML, scena vie, trecerea de la una la alta și greutatea lor. */
import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "default" });

const LIBER = "scena=3d&cadenta=libera";
const scena = (page: Page, nume: string) => page.locator(`[data-peisaj=${nume}] [data-scena]`);

async function porneste(page: Page, nume: string) {
  await page.locator(`[data-peisaj=${nume}] img`).scrollIntoViewIfNeeded();
  await page.locator(`[data-peisaj=${nume}]`).evaluate((e) => e.scrollIntoView({ block: "center" }));
  await expect(scena(page, nume)).toHaveAttribute("data-scena", "animata", { timeout: 30_000 });
}

for (const [ecran, width, height] of [
  ["lat", 1440, 900],
  ["telefon", 390, 844],
] as const) {
  test(`pe ecran ${ecran}, peisajele pornesc pe rând și câte unul`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    const erori: string[] = [];
    page.on("console", (m) => m.type() === "error" && erori.push(m.text()));
    page.on("pageerror", (e) => erori.push(e.message));
    await page.goto(`/?${LIBER}`);
    for (const nume of ["vale", "izvor", "lac"]) {
      await porneste(page, nume);
      await expect(page.locator("canvas")).toHaveCount(1);
      const img = (await page.locator(`[data-peisaj=${nume}] img`).boundingBox())!;
      const panza = (await page.locator(`[data-peisaj=${nume}] canvas`).boundingBox())!;
      for (const cheie of ["x", "y", "width", "height"] as const) expect(Math.abs(img[cheie] - panza[cheie]), `${nume} ${cheie}`).toBeLessThan(1.5);
    }
    // înapoi: cea dinainte pornește din nou
    await porneste(page, "vale");
    await expect(page.locator("canvas")).toHaveCount(1);
    expect(erori).toEqual([]);
  });
}

test("fără JavaScript se văd fotografia, titlul și butonul", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  for (const nume of ["vale", "izvor", "lac"]) {
    const sectiune = page.locator(`[data-peisaj=${nume}]`);
    await expect(sectiune.getByRole("heading", { level: 2 })).toBeVisible();
    await expect(sectiune.getByRole("link").first()).toBeVisible();
    await expect(sectiune.locator("img")).toHaveAttribute("alt", /.{20,}/);
  }
  await context.close();
});

test("cu mișcare redusă rămân fotografiile", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await page.locator("[data-peisaj=vale]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(3000);
  await expect(page.locator("canvas")).toHaveCount(0);
  await context.close();
});

test("straturile vin numai când peisajul e aproape de ecran", async ({ page }) => {
  const cerute: string[] = [];
  page.on("request", (c) => /peisaj|-harta|-apa\./.test(c.url()) && /harta|\.mp4/.test(c.url()) && cerute.push(c.url()));
  await page.goto(`/?${LIBER}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  expect(cerute.filter((u) => /(vale|izvor|lac)-(lat|inalt)/.test(u))).toEqual([]);
  await porneste(page, "vale");
  expect(cerute.filter((u) => u.includes("vale-lat")).length).toBeGreaterThanOrEqual(2);
});
