/**
 * `next dev` raportează erori pe care build-ul nu le vede (de exemplu validarea
 * navigării instant). Fiecare rută se deschide direct și prin navigare în browser.
 */
import { expect, test, type Page } from "@playwright/test";
import { inexistente, toate } from "./adrese";
import { PAROLA_TEST } from "./mediu-test";

/** Validarea din dev ajunge în browser după ce pagina s-a încărcat. */
const ASTEPTARE_VALIDARE = 3000;

/** Pagina din care se pleacă spre o rută, ca linkul real să existe. */
function plecare(cale: string) {
  if (cale.startsWith("/produs/")) return "/produse";
  if (cale.startsWith("/oferte/")) return "/oferte";
  if (cale.startsWith("/blog/")) return "/blog";
  return cale === "/" ? "/contact" : "/";
}

function urmaresteErori(page: Page) {
  const erori: string[] = [];
  page.on("console", (mesaj) => {
    // un 404 cerut intenționat apare în consolă ca resursă neîncărcată
    if (mesaj.type() === "error" && !mesaj.text().includes("status of 404")) {
      erori.push(mesaj.text().split("\n")[0]);
    }
  });
  page.on("pageerror", (eroare) => erori.push(eroare.message));
  return erori;
}

async function faraErori(page: Page, erori: string[]) {
  await page.waitForTimeout(ASTEPTARE_VALIDARE);
  expect(erori).toEqual([]);
  // fereastra de eroare a Next.js
  await expect(page.locator("nextjs-portal [role=dialog]")).toHaveCount(0);
}

/** Click pe link, dacă pagina de plecare are unul; altfel navigare din router. */
async function navigheaza(page: Page, cale: string) {
  await page.evaluate(() => Object.assign(window, { faraReincarcare: true }));
  // meniurile închise au și ele linkuri, dar nu se apasă
  const legatura = page.locator(`a[href="${cale}"]`).filter({ visible: true }).first();
  if (await legatura.count()) await legatura.click();
  else {
    await page.evaluate((destinatie) => {
      (window as unknown as { next: { router: { push(c: string): void } } }).next.router.push(destinatie);
    }, cale);
  }
  await expect(page).toHaveURL((url) => url.pathname === cale);
}

for (const { cale } of toate) {
  test(`dev, încărcare directă: ${cale}`, async ({ page }) => {
    const erori = urmaresteErori(page);
    const raspuns = await page.goto(cale);
    expect(raspuns?.status()).toBe(200);
    await faraErori(page, erori);
  });

  test(`dev, navigare din ${plecare(cale)}: ${cale}`, async ({ page }) => {
    const erori = urmaresteErori(page);
    await page.goto(plecare(cale));
    await faraErori(page, erori);
    await navigheaza(page, cale);
    await faraErori(page, erori);
  });
}

for (const plecareOferte of ["/contact", "/produs/produs-de-test-9-litri"]) {
  test(`dev, navigare din ${plecareOferte}: /oferte`, async ({ page }) => {
    const erori = urmaresteErori(page);
    await page.goto(plecareOferte);
    await faraErori(page, erori);
    await navigheaza(page, "/oferte");
    await faraErori(page, erori);
  });
}

for (const cale of inexistente) {
  test(`dev, 404 fără erori: ${cale.replace(/-[0-9a-f]{8}$/, "")}`, async ({ page }) => {
    const erori = urmaresteErori(page);
    const raspuns = await page.goto(cale);
    expect(raspuns?.status()).toBe(404);
    await faraErori(page, erori);
  });
}

test("dev, panoul fără erori", async ({ page }) => {
  test.setTimeout(240_000);
  const erori = urmaresteErori(page);
  await page.goto("/panou/intrare");
  await page.getByLabel("Email").fill("admin@example.test");
  await page.getByLabel("Parola").fill(PAROLA_TEST);
  await page.getByRole("button", { name: "Intră" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^Bună,/ })).toBeVisible();
  // navigare prin meniu, ca validarea din dev să vadă și trecerile dintre pagini
  for (const nume of ["Produse", "Oferte", "Comenzi", "Utilizatori", "Contul meu"]) {
    await page.getByRole("navigation").getByRole("link", { name: nume, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: nume })).toBeVisible();
    await faraErori(page, erori);
  }
  await page.getByRole("navigation").getByRole("link", { name: "Produse", exact: true }).click();
  await page.getByRole("link", { name: "Adaugă" }).click();
  await faraErori(page, erori);
});
