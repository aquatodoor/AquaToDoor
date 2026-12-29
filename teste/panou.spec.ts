/**
 * Panoul, prin browser, pe build-ul de producție: accesul, rolurile, și drumul
 * „adaug din panou, apare pe site fără redeploy”.
 */
import { createHmac, randomUUID } from "node:crypto";
import { PrismaClient, type Rol } from "@prisma/client";
import { expect, test, type Page } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { pentruCampData } from "../lib/timp";
import { intra, intraCa, ziDeLivrare } from "./ajutor-panou";
import { envTest, PAROLA_TEST } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

const sufix = () => randomUUID().slice(0, 6);

async function cont(rol: Rol, esteTest: boolean) {
  const email = `cont-${sufix()}@example.test`;
  const u = await db.user.create({ data: { email, name: `Cont ${rol}`, rol, esteTest, emailVerified: true } });
  await db.account.create({
    data: { userId: u.id, accountId: u.id, providerId: "credential", password: await hashPassword(PAROLA_TEST) },
  });
  return email;
}

/** Codul arătat de o aplicație de autentificare (RFC 6238). */
function codTotp(secretBase32: string) {
  const alfabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const biti = [...secretBase32.replace(/=+$/, "")].map((c) => alfabet.indexOf(c).toString(2).padStart(5, "0")).join("");
  const cheie = Buffer.from(biti.match(/.{8}/g)!.map((o) => parseInt(o, 2)));
  const pas = Buffer.alloc(8);
  pas.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const h = createHmac("sha1", cheie).update(pas).digest();
  const de = h[h.length - 1] & 15;
  return String((h.readUInt32BE(de) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

const salvat = (page: Page, mesaj: string) => expect(page.getByText(mesaj, { exact: true }).first()).toBeVisible();

test("fără sesiune, panoul trimite la intrare și nu dă date", async ({ page, request }) => {
  for (const cale of ["/panou", "/panou/produse", "/panou/comenzi", "/panou/utilizatori"]) {
    await page.goto(cale);
    await expect(page).toHaveURL(/\/panou\/intrare$/);
  }
  // un cookie inventat trece de Proxy, dar nu de verificarea de lângă date
  await page.context().addCookies([{ name: "panou.session_token", value: "inventat.semnatura", url: page.url() }]);
  await page.goto("/panou/produse");
  await expect(page).toHaveURL(/\/panou\/intrare$/);

  expect((await request.get("/panou/nu-exista")).status()).toBe(404);
  const incarcare = await request.post("/api/panou/incarca", { multipart: { dosar: "produse" } });
  expect(incarcare.status()).toBe(401);
});

test("cache-ul întreg se golește numai cu cheia internă", async ({ request }) => {
  expect((await request.post("/api/invalideaza")).status()).toBe(401);
  const corect = await request.post("/api/invalideaza", { headers: { authorization: `Bearer ${envTest.SECRET_INTERN}` } });
  expect(corect.status()).toBe(204);
});

test("parola greșită nu dă acces", async ({ page }) => {
  await intra(page, await cont("ADMINISTRATOR", true), "o-parola-gresita-000");
  await expect(page.getByRole("alert").filter({ hasText: "Email sau parolă greșită." })).toBeVisible();
  await page.goto("/panou/produse");
  await expect(page).toHaveURL(/\/panou\/intrare$/);
});

test("un cont care nu e de test configurează codul din aplicație înainte de orice", async ({ page }) => {
  const email = await cont("ADMINISTRATOR", false);
  await intra(page, email);
  await expect(page).toHaveURL(/\/panou\/cont$/);
  await page.goto("/panou/produse");
  await expect(page).toHaveURL(/\/panou\/cont$/);

  await page.getByLabel("Parola actuală").first().fill(PAROLA_TEST);
  await page.getByRole("button", { name: "Configurează codul" }).click();
  const cheie = (await page.locator("code").innerText()).trim();
  await page.getByLabel("Cod de 6 cifre").fill(codTotp(cheie));
  await page.getByRole("button", { name: "Confirmă" }).click();
  await expect(page.getByText("Codul din aplicație este activat pentru contul tău.").first()).toBeVisible();
  await page.goto("/panou/produse");
  await expect(page.getByRole("heading", { level: 1, name: "Produse" })).toBeVisible();

  // la intrarea următoare parola nu mai ajunge
  await page.context().clearCookies();
  await intra(page, email);
  await expect(page.getByLabel("Codul din aplicație")).toBeVisible();
  await page.goto("/panou/produse");
  await expect(page).toHaveURL(/\/panou\/intrare$/);
  await intra(page, email);
  await page.getByLabel("Codul din aplicație").fill("000000");
  await page.getByRole("button", { name: "Verifică" }).click();
  await expect(page.getByText("Codul nu este corect.")).toBeVisible();
  await page.getByLabel("Codul din aplicație").fill(codTotp(cheie));
  await page.getByRole("button", { name: "Verifică" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^Bună,/ })).toBeVisible();

  // un cont blocat spune că e blocat, și la un cod corect
  const { id: userId } = await db.user.findUniqueOrThrow({ where: { email } });
  await db.twoFactor.updateMany({ where: { userId }, data: { lockedUntil: new Date(Date.now() + 10 * 60_000) } });
  await page.context().clearCookies();
  await intra(page, email);
  await page.getByLabel("Codul din aplicație").fill(codTotp(cheie));
  await page.getByRole("button", { name: "Verifică" }).click();
  await expect(page.getByText("Contul este blocat temporar", { exact: false })).toBeVisible();
  await expect(page.getByText("Codul nu este corect.")).toHaveCount(0);
});

test.describe.serial("din panou pe site, fără redeploy", () => {
  const nr = sufix();
  const nume = `Sticlă din test ${nr}`;
  const slug = `sticla-din-test-${nr}`;
  const oferta = `Reducere din test ${nr}`;

  test("un produs nou, cu imagine și SEO", async ({ page, request }) => {
    // adresa dă 404 și rezultatul „nu există” intră în cache
    expect((await request.get(`/produs/${slug}`)).status()).toBe(404);

    await intraCa(page, "admin");
    await page.goto("/panou/produse/nou");
    await page.getByLabel("Nume", { exact: false }).first().fill(nume);
    await expect(page.getByLabel("Adresa paginii")).toHaveValue(slug);
    await page.getByLabel("Categorie").selectOption({ label: "Apă în sticle mici" });
    await page.getByLabel("Volumul unei sticle").fill("1500");
    await page.getByLabel("Sticle în bax").fill("6");
    await page.getByLabel("Publicat pe site").check();
    await page.getByLabel("Preț (lei)").fill("54,00");
    await page.getByLabel("Stoc (bucăți)").fill("10");
    await page.locator('input[type="file"]').first().setInputFiles("resurse/randari/produs-bax.webp");
    await expect(page.getByLabel("Text alternativ")).toBeVisible();
    await page.getByLabel("Rezumat").first().fill("Bax adăugat de un test.");
    await page.getByLabel("Descriere", { exact: false }).first().fill("Descriere scrisă în panou.");

    // fără text alternativ nu se publică
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await expect(page.getByText("Descrie imaginea în câteva cuvinte.").first()).toBeVisible();
    await page.getByLabel("Text alternativ").fill("Bax de șase sticle");

    await page.getByLabel("Titlu în Google").fill(`Titlu SEO ${nr}`);
    await page.getByLabel("Descriere în Google").fill(`Descriere SEO ${nr}`);
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await salvat(page, "A fost adăugat");
    await expect(page).toHaveURL(/\/panou\/produse\/[0-9a-f]{24}$/);

    await page.goto(`/produs/${slug}`);
    await expect(page.locator("h1")).toHaveText(nume);
    await expect(page).toHaveTitle(new RegExp(`Titlu SEO ${nr}`));
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", `Descriere SEO ${nr}`);
    await expect(page.getByText("54 lei").or(page.getByText("54,00 lei")).first()).toBeVisible();
    const imagine = page.getByRole("img", { name: "Bax de șase sticle" });
    await expect(imagine).toBeVisible();
    await expect.poll(() => imagine.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
    // o pagină pe care alt vizitator tocmai o genera la salvare se corectează după a doua golire (lib/date/goleste.ts)
    await expect(async () => {
      await page.goto("/produse/sticle-mici");
      await expect(page.getByRole("link", { name: nume })).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 10_000 });
  });

  test("o ofertă nouă apare la oferte, cu prețul calculat de server", async ({ page, request }) => {
    expect((await request.get(`/oferte/reducere-din-test-${nr}`)).status()).toBe(404);
    await page.goto("/oferte");
    await expect(page.getByRole("heading", { name: oferta })).toHaveCount(0);

    await intraCa(page, "admin");
    await page.goto("/panou/oferte/nou");
    await page.getByLabel("Nume", { exact: false }).first().fill(oferta);
    await page.getByLabel("Publicat pe site").check();
    await page.getByLabel("Felul ofertei").selectOption({ label: "Reducere în procente" });
    await page.getByLabel("Reducerea (%)").fill("25");
    await page.getByRole("group", { name: "Produsele ofertei" }).getByRole("button", { name: "Adaugă rând" }).click();
    await page.getByRole("group", { name: "Produsele ofertei" }).getByLabel("Produs").selectOption({ label: nume });
    await page.getByLabel("Rezumat").first().fill("Un sfert mai ieftin.");
    await page.getByLabel("Descriere", { exact: false }).first().fill("Ofertă adăugată de un test.");
    await page.getByLabel("Condiții").first().fill("Numai în teste.");
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await salvat(page, "A fost adăugat");

    await page.goto("/oferte");
    const card = page.locator("article").filter({ has: page.getByRole("heading", { name: oferta }) });
    await expect(card).toContainText("40,50 lei");
    await expect(card).toContainText("Economisești 13,50 lei");
    expect((await request.get(`/oferte/reducere-din-test-${nr}`)).status()).toBe(200);
  });

  test("schimbarea adresei creează redirect, iar readucerea ei nu face buclă", async ({ page, request }) => {
    const nou = `${slug}-nou`;
    await intraCa(page, "admin");

    const schimba = async (spre: string) => {
      await page.goto("/panou/produse");
      await page.getByRole("link", { name: nume }).click();
      await page.getByLabel("Adresa paginii").fill(spre);
      await page.getByRole("button", { name: "Salvează" }).click();
      await salvat(page, "Modificările au fost salvate");
    };
    const redirect = async (de: string) => {
      const raspuns = await request.get(de, { maxRedirects: 0 });
      return { cod: raspuns.status(), spre: new URL(raspuns.headers().location ?? de, "http://x").pathname + new URL(raspuns.headers().location ?? de, "http://x").search };
    };

    await schimba(nou);
    expect((await request.get(`/produs/${nou}`)).status()).toBe(200);
    expect(await redirect(`/produs/${slug}`)).toEqual({ cod: 308, spre: `/produs/${nou}` });
    // parametrii unei reclame nu se pierd
    expect(await redirect(`/produs/${slug}?utm_source=a`)).toEqual({ cod: 308, spre: `/produs/${nou}?utm_source=a` });
    await page.goto(`/produs/${slug}`);
    await expect(page).toHaveURL(new RegExp(`/produs/${nou}$`));

    await schimba(slug);
    await page.goto(`/produs/${slug}`);
    await expect(page.locator("h1")).toHaveText(nume);
    await page.goto(`/produs/${nou}`);
    await expect(page).toHaveURL(new RegExp(`/produs/${slug}$`));
  });

  test("un redirect scris de mână este verificat și apoi funcționează", async ({ page, request }) => {
    const veche = `/pagina-veche-${nr}`;
    await intraCa(page, "editor");
    await page.goto("/panou/redirecturi/nou");
    const incearca = async (deLa: string, catre: string) => {
      await page.getByLabel("Adresa veche").fill(deLa);
      await page.getByLabel("Adresa nouă").fill(catre);
      await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    };
    await incearca("/produse", "/oferte");
    await expect(page.getByText("Aceasta este o pagină care există.").first()).toBeVisible();
    await incearca(veche, veche);
    await expect(page.getByText("Adresa nu poate trimite spre ea însăși.").first()).toBeVisible();
    await incearca(veche, `/produs/${slug}`);
    await salvat(page, "A fost adăugat");
    const raspuns = await request.get(veche, { maxRedirects: 0 });
    expect(raspuns.status()).toBe(308);
    expect(new URL(raspuns.headers().location, "http://x").pathname).toBe(`/produs/${slug}`);
  });

  test("o comandă luată la telefon scade stocul", async ({ page }) => {
    await intraCa(page, "operator");
    await page.goto("/panou/comenzi/nou");
    const produs = page.getByLabel("Produs", { exact: true });
    await produs.selectOption(await produs.locator("option", { hasText: nume }).getAttribute("value"));
    await page.getByLabel("Cantitate").fill("10");
    await page.getByLabel("Nume").fill("Client de test");
    await page.getByLabel("Telefon").fill("069 000 111");
    await page.getByLabel("Localitate").fill("Localitate de test");
    await page.getByLabel("Strada și numărul").fill("Strada de test 1");
    await page.getByLabel("Intervalul").selectOption({ index: 1 });
    await page.getByLabel("Ziua livrării").fill(pentruCampData(ziDeLivrare(2)));
    await page.getByRole("button", { name: "Calculează totalul" }).click();
    // 10 baxuri cu 25% reducere, plus livrarea zonei de test
    await expect(page.getByText("435 lei").or(page.getByText("435,00 lei")).first()).toBeVisible();
    await page.getByRole("button", { name: "Salvează comanda" }).click();
    await expect(page).toHaveURL(/\/panou\/comenzi\/[0-9a-f]{24}$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Comanda \d+$/);

    await page.goto(`/produs/${slug}`);
    await expect(page.getByText("Epuizat")).toBeVisible();
  });
});

test("o adresă cerută înainte să existe apare imediat după salvare", async ({ page, request }) => {
  const id = sufix();
  const slug = `tema-din-test-${id}`;
  const cale = `/blog/categorie/${slug}`;
  expect((await request.get(cale)).status()).toBe(404);
  try {
    await intraCa(page, "editor");
    await page.goto("/panou/categorii-articole/nou");
    await page.getByLabel("Nume", { exact: false }).first().fill(`Temă din test ${id}`);
    await page.getByLabel("Introducere", { exact: false }).first().fill(`Introducerea temei ${id}.`);
    await page.getByRole("button", { name: "Adaugă", exact: true }).click();
    await expect(page).toHaveURL(/\/panou\/categorii-articole\/[0-9a-f]{24}$/);
    expect((await request.get(cale)).status()).toBe(200);
  } finally {
    await db.categorieBlog.deleteMany({ where: { slug } });
  }
});

test("rolurile: operatorul și editorul nu pot mai mult decât le este dat", async ({ page }) => {
  await intraCa(page, "operator");
  await page.goto("/panou/produse");
  await expect(page.getByRole("link", { name: "Adaugă" })).toHaveCount(0);
  await page.getByRole("link", { name: /Produs de test, 9 litri/ }).click();
  await expect(page.getByLabel("Preț (lei)")).toBeDisabled();
  await expect(page.getByLabel("Stoc (bucăți)")).toBeEnabled();
  await page.goto("/panou/produse/nou");
  await expect(page.getByRole("heading", { level: 1, name: "Nu ai acces aici" })).toBeVisible();
  await page.goto("/panou/utilizatori");
  await expect(page.getByRole("heading", { level: 1, name: "Nu ai acces aici" })).toBeVisible();
  const incarcare = await page.request.post("/api/panou/incarca", {
    headers: { origin: new URL(page.url()).origin },
    multipart: { dosar: "produse" },
  });
  expect(incarcare.status()).toBe(403);

  await page.context().clearCookies();
  await intraCa(page, "editor");
  await page.goto("/panou/comenzi");
  await expect(page.getByRole("heading", { level: 1, name: "Nu ai acces aici" })).toBeVisible();
  await page.goto("/panou/produse");
  await page.getByRole("link", { name: /Produs de test, 9 litri/ }).click();
  await expect(page.getByLabel("Preț (lei)")).toBeDisabled();
  await expect(page.getByLabel("Rezumat").first()).toBeEnabled();
});

test("panoul încape pe un telefon de 360 px", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await intraCa(page, "admin");
  const produs = await db.produs.findUniqueOrThrow({ where: { slug: "produs-de-test-9-litri" } });
  for (const cale of [
    "/panou",
    "/panou/produse",
    `/panou/produse/${produs.id}`,
    "/panou/oferte/nou",
    "/panou/zone/nou",
    "/panou/comenzi",
    "/panou/comenzi/nou",
    "/panou/utilizatori",
    "/panou/cont",
    "/panou/jurnal",
    "/panou/setari",
  ]) {
    await page.goto(cale);
    await expect(page.locator("h1")).toHaveCount(1);
    const revarsare = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(revarsare, cale).toBeLessThanOrEqual(0);
  }
});
