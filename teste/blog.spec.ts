/** Blogul (Task 21): textul în Markdown, apoi publicarea din panou. */
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { adresaPermisa, blocuri, sursa } from "../lib/blog/markdown";
import { DE_COMPLETAT } from "../config/site";
import { panou } from "../dictionare/panou";
import { hidratat, intraCa } from "./ajutor-panou";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

test("Markdown: cuprins, tabel, legături și secțiunea de surse", () => {
  const b = blocuri("# Titlu\n\nText **tare**\nși [rău](javascript:alert(1)).\n\n## Unu\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n- x\n- y\n\n## Unu\n\n## Surse\n\n- s", { faraSurse: true });
  expect(b.map((x) => x.tip)).toEqual(["paragraf", "titlu", "tabel", "lista", "titlu"]);
  expect(b.flatMap((x) => (x.tip === "titlu" ? [x.id] : []))).toEqual(["unu", "unu-2"]);
  expect(JSON.stringify(b)).not.toContain("javascript:");
  expect(adresaPermisa("//alt.example")).toBe(false);
  expect(sursa("EFSA, 2010: https://doi.org/1")).toEqual({ text: "EFSA, 2010", href: "https://doi.org/1" });
});

test("un articol publicat din panou apare pe site, în sitemap și în RSS", async ({ page, request }) => {
  test.slow();
  const id = randomUUID().slice(0, 6);
  const slug = `blog-${id}`;
  const titlu = `Cum verifici sigiliul ${id}`;
  const autor = await db.autor.create({ data: { slug: `a-${id}`, nume: `Autor ${id}` } });
  const lipsa = await db.autor.create({ data: { slug: `l-${id}`, nume: `${DE_COMPLETAT} ${id}` } });
  const tema = await db.categorieBlog.create({ data: { slug: `t-${id}`, nume: `Temă ${id}`, introducere: "Introducerea temei." } });
  const produs = await db.produs.findFirstOrThrow({ where: { publicat: true } });
  try {
    await intraCa(page, "editor");
    await page.goto("/panou/articole/nou");
    const camp = page.getByLabel(/^Titlu \*/);
    await hidratat(camp);
    await camp.fill(titlu);
    await page.getByLabel("Adresa paginii").fill(slug);
    await page.getByLabel(panou.articol.autor).selectOption(lipsa.id);
    await page.getByLabel(panou.articol.categorie).selectOption(tema.id);
    // datele de test nu intră în RSS
    await page.getByLabel(/^Date de test/).uncheck();
    await page.getByLabel(panou.articol.rezumat).first().fill("Rezumatul articolului.");
    await page.getByLabel(panou.articol.continut).first().fill("## Primul pas\n\nText.\n\n## Al doilea\n\nAlt text.");
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await expect(page).toHaveURL(/\/panou\/articole\/[0-9a-f]{24}$/);
    // ciorna nu există pentru vizitatori
    expect((await request.get(`/blog/${slug}`)).status()).toBe(404);
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain(slug);

    // Next.js ține ascuns formularul de adăugare după trecerea la editare
    const stare = page.getByLabel(/^Stare \*/).filter({ visible: true });
    await hidratat(stare);
    await stare.selectOption("PUBLICAT");
    await page.getByRole("button", { name: "Salvează" }).click();
    await expect(page.getByText(panou.validare.autorLipsa).first()).toBeVisible();
    expect((await db.articol.findUniqueOrThrow({ where: { slug } })).stare).toBe("CIORNA");

    await page.getByLabel(panou.articol.autor).filter({ visible: true }).selectOption(autor.id);
    await page.getByRole("button", { name: "Salvează" }).click();
    await expect.poll(async () => (await request.get("/sitemap.xml")).text()).toContain(`https://apapotabila.md/blog/${slug}<`);
    const rss = await request.get("/blog/rss.xml");
    expect(rss.headers()["content-type"]).toContain("application/rss+xml");
    await expect.poll(async () => (await request.get("/blog/rss.xml")).text(), { timeout: 15_000 }).toContain(titlu);

    await db.articol.update({ where: { slug }, data: { produseIds: [produs.id], surse: ["Sursă: https://example.test/s"] } });
    await fetch(new URL("/api/invalideaza", rss.url()), { method: "POST", headers: { authorization: `Bearer ${envTest.SECRET_INTERN}` } });
    await page.goto(`/blog/${slug}`);
    await expect(page.locator("h1")).toHaveText(titlu);
    await expect(page.getByRole("navigation", { name: "În articol" }).getByRole("link")).toHaveCount(2);
    await expect(page.getByRole("link", { name: produs.nume })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sursă" })).toHaveAttribute("href", "https://example.test/s");
    for (const cale of ["/blog", `/blog/categorie/${tema.slug}`]) {
      await page.goto(cale);
      await expect(page.getByRole("link", { name: titlu })).toBeVisible();
    }
  } finally {
    await db.articol.deleteMany({ where: { slug } });
    await db.autor.deleteMany({ where: { id: { in: [autor.id, lipsa.id] } } });
    await db.categorieBlog.delete({ where: { id: tema.id } });
  }
});
