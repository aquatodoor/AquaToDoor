import { expect, test, type Page } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });
test.beforeEach(({ page }) => page.route("https://www.googletagmanager.com/**", (r) => r.fulfill({ contentType: "text/javascript", body: "" })));

const banda = (page: Page) => page.locator("[data-consimtamant]");
const salvat = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("consimtamant-v1") ?? "null"));

for (const latime of [360, 1440]) {
  test(`Refuz și Accept sunt la fel de vizibile la ${latime} px`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: 800 });
    await page.goto("/");
    const butoane = ["Refuz", "Accept"].map((name) => banda(page).getByRole("button", { name, exact: true }));
    const [a, b] = await Promise.all(butoane.map((x) => x.boundingBox()));
    expect(Math.round(a!.width)).toBe(Math.round(b!.width));
    expect(a!.height).toBe(b!.height);
    expect(a!.y).toBe(b!.y);
    const [ca, cb] = await Promise.all(butoane.map((x) => x.getAttribute("class")));
    expect(ca).toBe(cb);
  });
}

test("fără alegere nu se salvează și nu se încarcă nimic de la alții", async ({ page, context }) => {
  const straine: string[] = [];
  page.on("request", (r) => {
    if (!["localhost", ""].includes(new URL(r.url()).hostname)) straine.push(r.url());
  });
  await page.goto("/");
  await expect(banda(page)).toBeVisible();
  expect(await salvat(page)).toBeNull();
  expect(await context.cookies()).toEqual([]);
  expect(straine).toEqual([]);
});

test("refuzul se ține minte; alegerea se schimbă din subsol și de pe pagina de cookies", async ({ page }) => {
  await page.goto("/");
  await banda(page).getByRole("button", { name: "Refuz" }).click();
  await expect(banda(page)).toHaveCount(0);
  expect(await salvat(page)).toMatchObject({ analiza: false, marketing: false });
  await page.reload();
  await expect(banda(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Alege cookie-urile" }).click();
  await banda(page).getByRole("button", { name: "Accept" }).click();
  expect(await salvat(page)).toMatchObject({ analiza: true, marketing: true });

  await page.goto("/politica-cookies");
  await expect(page.getByRole("checkbox", { name: "Marketing" })).toBeChecked();
  await page.getByRole("checkbox", { name: "Marketing" }).uncheck();
  await page.getByRole("button", { name: "Salvează alegerea" }).click();
  expect(await salvat(page)).toMatchObject({ analiza: true, marketing: false });
});

test("documentele au conținut și anunță că sunt proiect", async ({ page }) => {
  for (const cale of ["/politica-de-confidentialitate", "/termeni-si-conditii", "/politica-cookies"]) {
    await page.goto(cale);
    await expect(page.getByText("de verificat de jurist")).toBeVisible();
    await expect(page.locator("main section h2").nth(3)).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/în construcție|\{|\[DE COMPLETAT\]/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
