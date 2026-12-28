/** Pagina principală: coșul minim și criteriul „un produs în coș din primele două ecrane”. */
import { expect, test } from "@playwright/test";
import { curataLinii, MAXIM_BUCATI, MAXIM_LINII } from "../lib/cos/reguli";

for (const [width, height] of [
  [390, 844],
  [360, 640],
]) {
  test(`pe telefon un produs intră în coș din primele două ecrane: ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/", { waitUntil: "networkidle" });
    const buton = page.locator("#comanda-rapida").getByRole("button", { name: "Adaugă" }).first();
    const loc = (await buton.boundingBox())!;
    const bara = (await page.locator("[data-bara-jos]").boundingBox())!;
    // pagina nu e derulată, deci `y` este față de începutul ei
    expect(loc.y + loc.height).toBeLessThanOrEqual(2 * height - bara.height);

    const cos = page.locator("header [data-cos]");
    await expect(cos).toContainText("total 0 lei");
    await buton.click();
    await expect(page.getByRole("region", { name: "Notificări" })).toContainText("Adăugat în coș");
    await expect(cos).not.toContainText("total 0 lei");
    const total = await cos.innerText();
    await expect(page.locator("[data-bara-jos]")).toContainText(total.split("\n")[0]);

    // fără „networkidle”: la reîncărcare, legăturile aduse în avans din cache nu se mai închid
    await page.reload();
    await expect(cos).toHaveText(total, { useInnerText: true });
  });
}

test("mesajul de confirmare nu acoperă bara de jos pe tabletă", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.locator("#comanda-rapida").getByRole("button", { name: "Adaugă" }).first().click();
  const mesaj = page.getByRole("region", { name: "Notificări" }).locator("> div");
  await expect(mesaj).toBeVisible();
  // după animația de apariție
  await page.waitForTimeout(600);
  const m = (await mesaj.boundingBox())!;
  const bara = (await page.locator("[data-bara-jos]").boundingBox())!;
  expect(m.y + m.height).toBeLessThanOrEqual(bara.y);
});

test("un coș scris de mână în browser nu schimbă prețurile", async ({ page }) => {
  // totalul salvat e mincinos; serverul îl recalculează din linii
  await page.goto("/contact");
  await page.evaluate(() =>
    localStorage.setItem("cos-v1", JSON.stringify({ linii: [{ slug: "produs-de-test-9-litri", cantitate: 2 }], total: 1 })),
  );
  await page.goto("/", { waitUntil: "networkidle" });
  const cos = page.locator("header [data-cos]");
  await expect(cos).not.toContainText("0,01");
  await expect(cos).not.toContainText("total 0 lei");
});

test("secțiunile fără date reale nu apar, iar titlurile sunt unice", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main h1")).toHaveCount(1);
  const titluri = await page.locator("main h2").allInnerTexts();
  expect(new Set(titluri).size).toBe(titluri.length);
  expect(titluri).not.toContain("Ce spun cumpărătorii");
});

test("din coșul salvat se păstrează numai liniile valide", () => {
  const linie = (slug: unknown, cantitate: unknown) => ({ slug, cantitate });
  expect(curataLinii(null)).toEqual([]);
  expect(curataLinii("apa")).toEqual([]);
  const rele = [null, 5, "apa", {}, linie("apa", "abc"), linie("apa", 0), linie("apa", 1.5), linie("apa", MAXIM_BUCATI + 1), linie("NU VALID", 1), linie(7, 1)];
  expect(curataLinii([...rele, linie("apa", 2), linie("apa", 3)])).toEqual([{ slug: "apa", cantitate: 5 }]);
  expect(curataLinii([linie("apa", MAXIM_BUCATI), linie("apa", 1)])).toEqual([{ slug: "apa", cantitate: MAXIM_BUCATI }]);
  const multe = Array.from({ length: MAXIM_LINII + 5 }, (_, i) => linie(`apa-${i}`, 1));
  expect(curataLinii(multe)).toHaveLength(MAXIM_LINII);
});

test("un coș stricat în browser nu dărâmă antetul și nu blochează adăugarea", async ({ page }) => {
  const erori: string[] = [];
  page.on("pageerror", (e) => erori.push(String(e)));
  await page.goto("/contact");

  for (const linii of [
    [null],
    [{ slug: "produs-de-test-9-litri", cantitate: "abc" }],
    [{ slug: "produs-de-test-9-litri", cantitate: 0 }, { slug: "produs-de-test-9-litri", cantitate: 5000 }],
    [{ slug: "NU VALID", cantitate: 1 }],
  ]) {
    await page.evaluate((linii) => localStorage.setItem("cos-v1", JSON.stringify({ linii, total: "x" })), linii);
    await page.goto("/");
    const cos = page.locator("header [data-cos]");
    await expect(cos).toContainText("total 0 lei");
    await page.locator("#comanda-rapida").getByRole("button", { name: "Adaugă" }).first().click();
    await expect(cos).not.toContainText("total 0 lei");
  }
  expect(erori).toEqual([]);
});
