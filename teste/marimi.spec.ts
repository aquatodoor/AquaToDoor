/** Produsele care nu sunt apă (volum 0) și cele fără preț (preț la cerere). */
import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { formatMarime, pretPeLitru } from "../lib/preturi/format";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

const texte = { litru: "L", bucati: "buc." };

test("mărimea și prețul pe litru nu se inventează la ce nu e apă", () => {
  expect(formatMarime(9000, 1, texte)).toBe("9 L");
  expect(formatMarime(500, 12, texte)).toBe("12 × 0,5 L");
  expect(formatMarime(0, 50, texte)).toBe("50 buc.");
  expect(formatMarime(0, 1, texte)).toBe("");
  expect(pretPeLitru(4100, 0, 50)).toBe(0);
  expect(pretPeLitru(5000, 9000)).toBe(556);
});

test("un produs fără preț se vede, dar nu se comandă", async ({ page }) => {
  // șters la sfârșit; `esteTest` ține produsul departe de datele structurate
  const categorie = await db.categorie.findUniqueOrThrow({ where: { slug: "pompe-si-accesorii" } });
  const slug = `pompa-de-proba-${Date.now()}`;
  const produs = await db.produs.create({
    data: {
      slug, sku: slug, nume: "Pompă de probă", rezumat: "Pompă de probă.", descriere: `Pompă de probă ${slug}.`, categorieId: categorie.id,
      volumMl: 0, pret: 0, stoc: 5, publicat: true, esteTest: true,
      imagini: [],
    },
  });
  const invalideaza = () =>
    page.request.post("/api/invalideaza", { headers: { authorization: `Bearer ${envTest.SECRET_INTERN}` } });
  try {
    await invalideaza();
    await page.goto(`/produs/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Pompă de probă");
    await expect(page.locator("main").getByText("Preț la cerere").first()).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: "Întreabă prețul" }).first()).toHaveAttribute("href", /contact/);
    await expect(page.locator("main h1 ~ * , main section").first().getByRole("button", { name: /Adaugă/ })).toHaveCount(0);
    expect(await page.locator("main").innerText()).not.toMatch(/\b0 lei|NaN|Infinity|lei\/L\b.*0/);
  } finally {
    await db.produs.delete({ where: { id: produs.id } });
    await invalideaza();
  }
});
