/** Pagina de produs: prețul din coș, comanda într-un click, bara de jos, datele structurate. */
import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { tablouPret } from "../lib/preturi/produs";
import { livrareDinZone } from "../lib/seo/date-structurate";
import { amprentaText } from "../lib/seo/text";
import { hidratat, intraCa } from "./ajutor-panou";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

const PAGINA = "/produs/produs-de-test-9-litri";

test("treptele și totalul vin din calculul comenzii", () => {
  const produs = { id: "p", pret: 5000, garantie: 0, reduceriCantitate: [{ deLa: 10, procent: 20 }, { deLa: 5, procent: 5 }] };
  const oferta = { id: "o", nume: "O", tip: "PROCENT" as const, valoare: 10, cumperi: null, primesti: null, produseIds: ["p"] };
  expect(tablouPret(produs, []).trepte).toEqual([
    { deLa: 1, unitar: 5000 },
    { deLa: 5, unitar: 4750 },
    { deLa: 10, unitar: 4000 },
  ]);
  // oferta de 10% bate treapta de 5%, care nu se mai arată
  const cu = tablouPret(produs, [oferta]);
  expect(cu.trepte).toEqual([
    { deLa: 1, unitar: 4500 },
    { deLa: 10, unitar: 4000 },
  ]);
  expect([cu.totaluri[0], cu.totaluri[4], cu.totaluri[9], cu.totaluri.length]).toEqual([4500, 22500, 40000, 99]);
});

test("livrarea se declară numai pentru zone reale cu regiune cunoscută", () => {
  const zona = { localitati: ["Chișinău"], cost: 3000, esteTest: false };
  expect(livrareDinZone([zona])).toEqual([{ cost: 3000, regiuni: ["MD-CU"] }]);
  expect(livrareDinZone([{ ...zona, esteTest: true }])).toEqual([]);
  expect(livrareDinZone([{ ...zona, localitati: ["Chișinău", "Localitate necunoscută"] }])).toEqual([]);
  expect(livrareDinZone([{ ...zona, localitati: [] }])).toEqual([]);
});

test("o descriere cu altă cifră sau altă punctuație este tot copiată", () => {
  expect(amprentaText("Bidon de 9 litri, pentru birou.")).toBe(amprentaText("  BIDON de 5 litri pentru birou"));
  expect(amprentaText("Bidon pentru birou")).not.toBe(amprentaText("Bidon pentru acasă"));
});

test("niciun produs publicat nu are descrierea altuia", async () => {
  const produse = await db.produs.findMany({ where: { publicat: true, slug: { startsWith: "produs-de-test" } } });
  expect(new Set(produse.map((p) => amprentaText(p.descriere))).size).toBe(produse.length);
});

test("panoul refuză publicarea cu descrierea altui produs", async ({ page }) => {
  const [unu, doi] = await db.produs.findMany({
    where: { slug: { in: ["produs-de-test-9-litri", "produs-de-test-pachet"] } },
    orderBy: { ordine: "asc" },
  });
  await intraCa(page, "admin");
  await page.goto(`/panou/produse/${doi.id}`);
  const descriere = page.getByLabel("Descriere", { exact: false }).first();
  await hidratat(descriere);
  await descriere.fill(unu.descriere);
  await page.getByRole("button", { name: "Salvează", exact: true }).click();
  await expect(page.getByText(`Descrierea este copiată de la produsul „${unu.nume}”`).first()).toBeVisible();
  expect((await db.produs.findUniqueOrThrow({ where: { id: doi.id } })).descriere).toBe(doi.descriere);
});

test("prețul de pe pagină este cel care ajunge în coș", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  // oferta de test: 50 de lei minus 10%
  await expect(page.locator("main [data-pret]")).toContainText("45 lei");
  await expect(page.getByRole("link", { name: /Ofertă de test/ }).first()).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Crește cantitatea" }).first().click();
  await expect(page.locator("main [data-total]")).toHaveText("90 lei");
  await page.getByRole("main").getByRole("button", { name: "Adaugă în coș" }).filter({ visible: true }).first().click();
  await expect(page.getByText("Total în coș: 90 lei.")).toBeVisible();
});

for (const javaScriptEnabled of [true, false]) {
  test.describe(javaScriptEnabled ? "cu JavaScript" : "fără JavaScript", () => {
    test.use({ javaScriptEnabled });

    test("comanda într-un click ajunge în panou o singură dată", async ({ page }) => {
      const telefon = javaScriptEnabled ? "069 111 222" : "069 333 444";
      const e164 = javaScriptEnabled ? "+37369111222" : "+37369333444";
      await db.mesajContact.deleteMany({ where: { contact: e164 } });

      const trimite = async (numar: string) => {
        // fără „networkidle”: la a doua încărcare, cererile de preîncărcare luate din cache nu se mai închid
        await page.goto(PAGINA);
        await page.getByText("Comandă într-un click").click();
        if (javaScriptEnabled) await hidratat(page.getByLabel("Numele tău"));
        await page.getByLabel("Numele tău").fill("Cumpărător de probă");
        await page.getByLabel("Telefon", { exact: false }).last().fill(numar);
        await page.getByRole("button", { name: "Trimite cererea" }).click();
      };

      await trimite("123");
      await expect(page.getByText("Scrie un număr de forma 069 123 456.")).toBeVisible();
      await expect(page.getByLabel("Numele tău")).toHaveValue("Cumpărător de probă");

      for (let i = 0; i < 2; i++) {
        await trimite(telefon);
        await expect(page.getByText(`Te sunăm la ${e164}`)).toBeVisible();
      }
      const mesaje = await db.mesajContact.findMany({ where: { contact: e164 } });
      expect(mesaje).toHaveLength(1);
      expect(mesaje[0].mesaj).toContain("1 × Produs de test, 9 litri (cod TEST-9L). Produse: 45 lei");
      await db.mesajContact.deleteMany({ where: { contact: e164 } });
    });
  });
}

test("pe telefon butonul de cumpărare rămâne jos, deasupra barei de navigare", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  const bara = page.locator("[data-bara-cumparare]");
  const buton = bara.getByRole("button", { name: "Adaugă în coș" });
  for (const loc of [0, 1500, 99_999]) {
    await page.evaluate((y) => window.scrollTo(0, y), loc);
    await expect(buton).toBeInViewport({ ratio: 1 });
    const jos = (await page.locator("[data-bara-jos]").boundingBox())!;
    const sus = (await bara.boundingBox())!;
    expect(Math.abs(sus.y + sus.height - jos.y)).toBeLessThan(1.5);
  }
  // sfârșitul subsolului nu rămâne sub bare
  const ultim = (await page.locator("[data-subsol-sfarsit] *").last().boundingBox())!;
  expect(ultim.y + ultim.height).toBeLessThanOrEqual((await bara.boundingBox())!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("pe tabletă mesajul de confirmare stă deasupra barelor de jos", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto(PAGINA, { waitUntil: "networkidle" });
  const bara = page.locator("[data-bara-cumparare]");
  await bara.getByRole("button", { name: "Adaugă în coș" }).click();
  const mesaj = page.getByText("Total în coș: 45 lei.");
  await expect(mesaj).toBeVisible();
  await expect
    .poll(async () => {
      const m = (await mesaj.boundingBox())!;
      return m.y + m.height - (await bara.boundingBox())!.y;
    })
    .toBeLessThanOrEqual(0);
});
