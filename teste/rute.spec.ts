import { expect, test } from "@playwright/test";
import { inexistente, nou, toate } from "./adrese";

for (const { cale, ruta } of toate) {
  test(`200, un singur H1 și indexare corectă: ${cale}`, async ({ page }) => {
    const erori: string[] = [];
    page.on("console", (mesaj) => mesaj.type() === "error" && erori.push(mesaj.text()));
    page.on("pageerror", (eroare) => erori.push(eroare.message));

    await page.setViewportSize({ width: 360, height: 800 });
    const raspuns = await page.goto(cale, { waitUntil: "networkidle" });

    expect(raspuns?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "ro");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(/\S/);

    const noindex = page.locator('meta[name="robots"][content*="noindex"]');
    if (ruta.indexare) await expect(noindex).toHaveCount(0);
    else await expect(noindex).not.toHaveCount(0);

    const revarsare = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(revarsare).toBeLessThanOrEqual(0);
    expect(erori).toEqual([]);
  });
}

test("titlurile rutelor sunt unice", async ({ request }) => {
  const titluri = await Promise.all(
    toate.map(async ({ cale }) => (await (await request.get(cale)).text()).match(/<title>(.*?)<\/title>/)?.[1]),
  );
  expect(new Set(titluri).size).toBe(toate.length);
});

// Googlebot primea 200 la prima cerere fără ensureStatic (docs/arhitectura.md, 3.3)
const googlebot = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";

for (const cale of inexistente) {
  test(`404 real de la prima cerere: ${cale.replace(/-[0-9a-f]{8}$/, "")}`, async ({ request }) => {
    const prima = await request.head(cale, { headers: { "user-agent": googlebot } });
    expect(prima.status()).toBe(404);
    const aDoua = await request.get(cale);
    expect(aDoua.status()).toBe(404);
    // paginile au meta; rutele fără pagină (API, panou) trimit antetul
    const robots = aDoua.headers()["x-robots-tag"] ?? (await aDoua.text());
    expect(robots).toContain("noindex");
  });
}

test("pagina 404 este în română și are cale de întoarcere", async ({ page }) => {
  for (const cale of [`/${nou()}`, `/produs/${nou()}`]) {
    await page.goto(cale);
    await expect(page.locator("html")).toHaveAttribute("lang", "ro");
    await expect(page.locator("h1")).toHaveText("Pagina nu a fost găsită");
    await expect(page.getByRole("link", { name: "Mergi la pagina principală" })).toBeVisible();
  }
});

for (const [ceruta, destinatie] of [
  ["/ro", "/"],
  ["/ro/produse", "/produse"],
  ["/ro/produse?sortare=pret", "/produse?sortare=pret"],
  ["/ro//exemplu.test", "/ro/exemplu.test"],
]) {
  test(`redirect permanent: ${ceruta}`, async ({ request }) => {
    const raspuns = await request.get(ceruta, { maxRedirects: 0 });
    expect(raspuns.status()).toBe(308);
    expect(raspuns.headers().location).toBe(destinatie);
  });
}

test("legătura de sărit la conținut este prima la tastatură", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const legatura = page.getByRole("link", { name: "Sari la conținut" });
  await expect(legatura).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});
