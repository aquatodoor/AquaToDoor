import { expect, test, type Locator, type Page } from "@playwright/test";

const derulare = (page: Page) => page.evaluate(() => Math.round(scrollY));
const deruleaza = (page: Page, top: number) =>
  page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);
const mesaje = (page: Page) => page.getByRole("region", { name: "Notificări" }).getByRole("button");

async function deschide(page: Page) {
  await page.goto("/design-system", { waitUntil: "networkidle" });
  return {
    adauga: page.locator("#produse article").first().getByRole("button", { name: "Adaugă" }),
    confirmare: page.getByRole("button", { name: "Arată confirmarea" }),
    eroare: page.getByRole("button", { name: "Arată o eroare" }),
  };
}

/** Clic din program: nu mută focusul și merge și sub voalul sertarului. */
const apasaFaraFocus = (buton: Locator) => buton.evaluate((el: HTMLElement) => el.click());

for (const [nume, ecran] of [
  ["mouse, 1440", { viewport: { width: 1440, height: 900 } }],
  ["atingere, 360", { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }],
] as const) {
  test.describe(nume, () => {
    test.use(ecran);
    const apasa = (locator: Locator) => ("hasTouch" in ecran ? locator.tap() : locator.click());

    test("închiderea confirmării nu mișcă pagina", async ({ page }) => {
      const { adauga } = await deschide(page);
      await apasa(adauga);
      await expect(mesaje(page)).toHaveCount(1);
      await deruleaza(page, (await derulare(page)) + 1500);
      const inainte = await derulare(page);
      await apasa(mesaje(page));
      await expect(mesaje(page)).toHaveCount(0);
      expect(await derulare(page)).toBe(inainte);
    });

    test("închiderea unei erori nu mișcă pagina", async ({ page }) => {
      const { eroare } = await deschide(page);
      await apasa(eroare);
      await deruleaza(page, 0);
      await apasa(mesaje(page));
      await expect(mesaje(page)).toHaveCount(0);
      expect(await derulare(page)).toBe(0);
    });
  });
}

test("dispariția de la sine, după închiderea altui mesaj, nu mișcă pagina", async ({ page }) => {
  const { confirmare, eroare } = await deschide(page);
  await page.clock.install();
  await confirmare.click();
  await eroare.click();
  await deruleaza(page, 0);
  // focusul trece pe confirmarea rămasă, care apoi dispare singură
  await mesaje(page).last().click();
  await expect(mesaje(page)).toHaveCount(1);
  await page.mouse.move(0, 0);
  await page.clock.runFor(7000);
  await expect(mesaje(page)).toHaveCount(0);
  expect(await derulare(page)).toBe(0);
});

test("la tastatură, închiderea readuce focusul și pagina la buton", async ({ page }) => {
  const { eroare } = await deschide(page);
  await eroare.focus();
  await page.keyboard.press("Enter");
  await mesaje(page).focus();
  await deruleaza(page, 0);
  await page.keyboard.press("Enter");
  await expect(eroare).toBeFocused();
  await expect(eroare).toBeInViewport();
});

test("un mesaj nou nu ia focusul de pe cel folosit", async ({ page }) => {
  const { confirmare, eroare } = await deschide(page);
  await eroare.click();
  await mesaje(page).focus();
  await apasaFaraFocus(confirmare);
  await expect(mesaje(page)).toHaveCount(2);
  await expect(mesaje(page).first()).toBeFocused();
});

test("în sertar, eroarea are prioritate față de confirmările venite după ea", async ({ page }) => {
  const { confirmare, eroare } = await deschide(page);
  await eroare.click();
  await confirmare.click();
  await page.getByRole("button", { name: "Deschide coșul" }).click();
  const sertar = page.getByRole("dialog");
  await expect(sertar.getByRole("alert")).toContainText("Comanda nu a plecat");
  // nici trei confirmări la rând nu o scot din listă
  for (let i = 0; i < 3; i += 1) await apasaFaraFocus(confirmare);
  await expect(sertar.getByRole("alert")).toContainText("Comanda nu a plecat");
  await sertar.getByRole("button", { name: "Închide notificarea" }).click();
  await expect(sertar.getByRole("region", { name: "Notificări" })).toContainText("Adăugat în coș");
});
