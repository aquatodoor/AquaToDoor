/**
 * Pagina de ofertă și programul ofertelor și bannerelor. Proiect separat în
 * Playwright: pune pentru câteva zeci de secunde un banner deasupra produselor.
 */
import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
const nr = Date.now().toString(36);
const antet = { authorization: `Bearer ${envTest.SECRET_INTERN}` };

test.describe.configure({ mode: "serial" });
test.afterAll(async ({ request }) => {
  await db.banner.deleteMany({ where: { titlu: { contains: nr } } });
  await db.oferta.deleteMany({ where: { slug: { contains: nr } } });
  await request.post("/api/invalideaza", { headers: antet });
  await db.$disconnect();
});

const oferta = (slug: string, date: Partial<Parameters<typeof db.oferta.create>[0]["data"]> & { produseIds: string[] }) =>
  db.oferta.create({
    data: {
      slug,
      nume: `Ofertă ${slug}`,
      publicat: true,
      ordine: 900,
      tip: "PROCENT",
      valoare: 20,
      rezumat: "Din teste.",
      continut: "Adăugată de un test.",
      conditii: "Numai în teste.",
      incepeLa: new Date(Date.now() - 60_000),
      ...date,
    },
  });

test("pagina ofertei arată economia, iar butonul pune în coș exact prețul ei", async ({ page, request }) => {
  const mic = await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" } });
  const pachet = await oferta(`pachet-${nr}`, { tip: "PRET_PACHET", valoare: 12_000, produseIds: [mic.id, mic.id, mic.id] });
  await request.post("/api/invalideaza", { headers: antet });

  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(`/oferte/${pachet.slug}`, { waitUntil: "networkidle" });
  const principal = page.getByRole("main");
  await expect(principal.locator("[data-pret]")).toContainText("120 lei");
  await expect(principal.locator("[data-economie]")).toHaveText(`Economisești ${(3 * mic.pret - 12_000) / 100} lei`);
  await expect(principal.getByText("3 × Produs de test", { exact: false }).first()).toBeVisible();
  await expect(principal.locator("dd", { hasText: "Numai în teste." })).toBeVisible();
  await expect(page.locator("h1")).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

  await principal.getByRole("button", { name: "Adaugă oferta în coș" }).click();
  await expect(page.getByText("Total în coș: 120 lei.")).toBeVisible();
});

test("un banner apare și dispare singur la momentele programate", async ({ page, request }) => {
  test.setTimeout(240_000);
  const produs = await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" } });
  const model = await db.banner.findFirstOrThrow({ where: { pozitie: "acasa-principal" } });
  const sfarsit = new Date(Date.now() + 80_000);
  const scurta = await oferta(`scurta-${nr}`, { produseIds: [produs.id], seTerminaLa: sfarsit });
  const titlu = `Banner programat ${nr}`;
  await db.banner.create({
    data: {
      pozitie: "produse-sus",
      titlu,
      buton: "Vezi oferta",
      // legat numai prin adresă: urmează oricum perioada ofertei
      catre: `/oferte/${scurta.slug}`,
      publicat: true,
      incepeLa: new Date(Date.now() + 15_000),
      imagineDesktop: model.imagineDesktop,
      imagineMobil: model.imagineMobil,
    },
  });
  await request.post("/api/invalideaza", { headers: antet });
  const html = async (cale: string) => (await request.get(cale)).text();
  expect(await html("/produse")).not.toContain(titlu);

  // începutul: îl prinde sarcina programată, fără nicio salvare și fără invalidare din test
  await expect.poll(() => html("/produse"), { timeout: 60_000, intervals: [2_000] }).toContain(titlu);
  expect((await request.post("/api/sarcini/oferte")).status()).toBe(401);

  await page.goto("/produse");
  await expect(page.getByRole("heading", { name: titlu })).toBeVisible();
  await expect(page.locator("[data-banner] picture source")).toHaveAttribute("media", "(width >= 64rem)");

  // sfârșitul: pe pagina deja deschisă dispare fără reîncărcare
  await expect(page.getByRole("heading", { name: titlu })).toHaveCount(0, { timeout: sfarsit.getTime() - Date.now() + 10_000 });
  await expect.poll(() => html("/produse"), { timeout: 60_000, intervals: [2_000] }).not.toContain(titlu);
  await expect.poll(() => html("/oferte"), { timeout: 30_000, intervals: [2_000] }).not.toContain(scurta.nume);

  await page.goto(`/oferte/${scurta.slug}`);
  await expect(page.getByText("Oferta s-a încheiat", { exact: true })).toBeVisible();
  await expect(page.getByRole("main").locator("[data-pret]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Adaugă oferta în coș" })).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await html("/sitemap.xml")).not.toContain(scurta.slug);
});

test("o ofertă încheiată care revine rămâne indexabilă și în sitemap", async ({ page, request }) => {
  const produs = await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" } });
  const revine = await oferta(`revine-${nr}`, {
    produseIds: [produs.id],
    recurenta: true,
    incepeLa: new Date(Date.now() - 120_000),
    seTerminaLa: new Date(Date.now() - 60_000),
  });
  const programata = await oferta(`programata-${nr}`, { produseIds: [produs.id], incepeLa: new Date(Date.now() + 86_400_000) });
  await request.post("/api/invalideaza", { headers: antet });
  await page.goto(`/oferte/${revine.slug}`);
  await expect(page.getByText("Oferta s-a încheiat", { exact: true })).toBeVisible();
  await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
  expect(await (await request.get("/sitemap.xml")).text()).toContain(revine.slug);
  expect((await request.get(`/oferte/${programata.slug}`)).status()).toBe(404);
});
