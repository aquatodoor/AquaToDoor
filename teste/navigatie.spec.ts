/** Antetul, subsolul, meniurile și bara de jos (Task 10). */
import { expect, test, type Page } from "@playwright/test";
import { DE_COMPLETAT, site } from "../config/site";
import { contacte } from "../lib/contacte";
import { categorii } from "../lib/date/date-test";
import { alegePrag } from "../lib/preturi/prag";
import { toate } from "./adrese";

const desktop = { width: 1440, height: 900 };
const telefon = { width: 390, height: 844 };

/** Numele elementului cu focus, cum l-ar anunța cititorul de ecran (pe scurt). */
const focalizat = (page: Page) =>
  page.evaluate(() => {
    const e = document.activeElement as HTMLElement;
    return (e.getAttribute("aria-label") ?? e.textContent ?? "").trim();
  });

async function pana(page: Page, nume: string) {
  const vazute: string[] = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    vazute.push(await focalizat(page));
    if (vazute.at(-1)!.startsWith(nume)) return vazute;
  }
  throw new Error(`„${nume}” nu a primit focus: ${vazute.join(" | ")}`);
}

test("tastatură, ecran lat: tot meniul, cu categoriile, și Esc", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/contact", { waitUntil: "networkidle" });

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Sari la conținut" })).toBeFocused();
  await pana(page, "Categorii de produse");

  const panou = page.locator("header details");
  const categorie = panou.getByRole("link", { name: categorii[0].nume });
  await expect(categorie).toBeHidden();
  await page.keyboard.press("Enter");
  await expect(categorie).toBeVisible();
  // din panou, pe rând: „Toate produsele” și fiecare categorie
  for (const nume of ["Toate produsele", ...categorii.map((c) => c.nume)]) {
    await page.keyboard.press("Tab");
    expect(await focalizat(page)).toContain(nume);
  }
  await page.keyboard.press("Escape");
  await expect(categorie).toBeHidden();
  await expect(panou.locator("summary")).toBeFocused();

  // restul meniului, în ordinea de pe ecran, apoi coșul
  for (const nume of ["Oferte", "Pentru companii", "Livrare", "Blog", "Contact"]) {
    await page.keyboard.press("Tab");
    expect(await focalizat(page)).toBe(nume);
  }
  await page.keyboard.press("Tab");
  await expect(page.locator("header [data-cos]")).toBeFocused();
});

test("panoul de categorii se închide după navigare și marchează pagina curentă", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/contact", { waitUntil: "networkidle" });
  const antet = page.locator("header:visible");
  await expect(antet.getByRole("link", { name: "Contact", exact: true })).toHaveAttribute("aria-current", "page");

  await antet.locator("summary").click();
  await antet.locator("details").getByRole("link", { name: categorii[1].nume }).click();
  await expect(page).toHaveURL(`/produse/${categorii[1].slug}`);
  await expect(antet.locator("details")).not.toHaveAttribute("open");
  await expect(antet.getByRole("link", { name: "Produse", exact: true })).toHaveAttribute("aria-current", "true");
  await expect(antet.getByRole("link", { name: "Contact", exact: true })).not.toHaveAttribute("aria-current");

  // și la click în afara lui
  await antet.locator("summary").click();
  await page.mouse.click(5, 800);
  await expect(antet.locator("details")).not.toHaveAttribute("open");
});

test("tastatură, telefon: meniul ține focusul, se închide cu Esc și îl dă înapoi", async ({ page }) => {
  await page.setViewportSize(telefon);
  await page.goto("/contact", { waitUntil: "networkidle" });
  const buton = page.getByRole("button", { name: "Meniu", exact: true });
  const foaie = page.getByRole("dialog", { name: "Meniu" });

  await pana(page, "Meniu");
  await page.keyboard.press("Enter");
  await expect(foaie).toBeVisible();
  await expect(foaie.getByRole("button", { name: "Închide meniul" })).toBeFocused();
  await expect(page.locator("main")).toHaveAttribute("inert", "");

  // un ciclu întreg prin foaie: focusul nu ajunge în pagina din spate
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest("main, header, footer")))).toBe(false);
  }

  await page.keyboard.press("Escape");
  await expect(foaie).toBeHidden();
  await expect(buton).toBeFocused();
  await expect(page.locator("[inert]")).toHaveCount(0);

  await page.keyboard.press("Enter");
  await foaie.getByRole("link", { name: categorii[0].nume }).press("Enter");
  await expect(page).toHaveURL(`/produse/${categorii[0].slug}`);
  await expect(foaie).toBeHidden();
  await expect(page.locator("[inert]")).toHaveCount(0);
});

test.describe("fără JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("categoriile se deschid și legăturile sunt în pagină", async ({ page }) => {
    await page.setViewportSize(desktop);
    await page.goto("/contact");
    for (const cale of ["/produse", "/oferte", "/pentru-companii", "/livrare-si-returnare", "/blog", "/contact", "/cos"]) {
      await expect(page.locator(`header a[href="${cale}"]`).first()).toBeVisible();
    }
    for (const c of categorii) await expect(page.locator(`header details a[href="/produse/${c.slug}"]`)).toBeAttached();
    await page.locator("header summary").press("Enter");
    await page.locator("header details").getByRole("link", { name: categorii[0].nume }).click();
    await expect(page).toHaveURL(`/produse/${categorii[0].slug}`);
  });

  test("bara de sus își arată textul", async ({ page }) => {
    for (const fereastra of [telefon, desktop]) {
      await page.setViewportSize(fereastra);
      for (const cale of ["/", "/contact", `/produse/${categorii[0].slug}`, "/nu-exista", "/produs/nu-exista"]) {
        await page.goto(cale);
        const mesaj = page.locator("[data-bara-sus] p").first();
        await expect(mesaj, cale).toBeVisible();
        await expect(mesaj, cale).toHaveText(/\p{L}/u);
      }
    }
  });

  test("meniul de telefon se deschide și se închide", async ({ page }) => {
    await page.setViewportSize(telefon);
    await page.goto("/contact");
    await page.getByRole("button", { name: "Meniu", exact: true }).click();
    const foaie = page.getByRole("dialog", { name: "Meniu" });
    await expect(foaie).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(foaie).toBeHidden();
    await page.getByRole("button", { name: "Meniu", exact: true }).click();
    await foaie.getByRole("link", { name: "Pentru companii" }).click();
    await expect(page).toHaveURL("/pentru-companii");
  });
});

test("legăturile și butoanele din antet și din bara de jos au cel puțin 44 px", async ({ page }) => {
  await page.goto("/contact", { waitUntil: "networkidle" });
  for (const latime of [360, 1024, 1440]) {
    await page.setViewportSize({ width: latime, height: 800 });
    const mici = await page.locator("header :is(a, button, summary), [data-bara-jos] a").evaluateAll((elemente) =>
      elemente
        .map((e) => ({ nume: (e.getAttribute("aria-label") ?? e.textContent ?? "").trim(), r: e.getBoundingClientRect() }))
        // cele ascunse la lățimea asta nu au cutie
        .filter(({ r }) => r.width > 0 && (r.width < 43.5 || r.height < 43.5))
        .map(({ nume, r }) => `${nume} ${Math.round(r.width)}x${Math.round(r.height)}`),
    );
    expect(mici, `${latime}px`).toEqual([]);
  }
});

test("tastatură, telefon: după „Meniu” vine conținutul, iar bara de jos la sfârșit", async ({ page }) => {
  await page.setViewportSize(telefon);
  await page.goto("/contact", { waitUntil: "networkidle" });
  const unde = () => page.evaluate(() => document.activeElement?.closest("main, footer, [data-bara-jos]")?.tagName ?? "");

  await page.getByRole("button", { name: "Meniu", exact: true }).focus();
  await page.keyboard.press("Tab");
  expect(await unde()).toBe("MAIN");

  await page.locator("footer nav a").last().focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("[data-bara-jos] a").first()).toBeFocused();
});

for (const inaltime of [640, 740]) {
  test(`meniul de telefon ține comanda la vedere și nu acoperă focusul: 360x${inaltime}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: inaltime });
    await page.goto("/contact", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Meniu", exact: true }).click();
    const foaie = page.getByRole("dialog", { name: "Meniu" });
    const comanda = foaie.getByRole("link", { name: "Comandă apă" });
    await expect(comanda).toBeInViewport({ ratio: 1 });

    // focusul pornește de la „Închide”, al doilea element: restul, până la „Comandă apă”
    const elemente = await foaie.locator("a, button").count();
    for (let i = 2; i < elemente; i++) {
      await page.keyboard.press("Tab");
      const liber = await page.evaluate(() => {
        const e = document.activeElement!;
        const r = e.getBoundingClientRect();
        return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      expect(liber, await focalizat(page)).toBe(true);
    }
    await expect(comanda).toBeFocused();
  });
}

test("după navigare spre coș, subsolul nu păstrează locul barei de jos", async ({ page }) => {
  await page.setViewportSize(telefon);
  await page.goto("/contact", { waitUntil: "networkidle" });
  const sfarsit = page.locator("[data-subsol-sfarsit]:visible");
  await expect(sfarsit).not.toHaveCSS("padding-bottom", "0px");

  await page.locator("header [data-cos]").click();
  await expect(page).toHaveURL("/cos");
  await expect(page.locator("[data-bara-jos]:visible")).toHaveCount(0);
  await expect(sfarsit).toHaveCSS("padding-bottom", "0px");
});

for (const [nume, fereastra] of [
  ["telefon", { width: 360, height: 740 }],
  ["telefon culcat", { width: 844, height: 390 }],
  ["tabletă", { width: 768, height: 1024 }],
] as const) {
  test(`bara de jos nu acoperă sfârșitul paginii și nici focusul: ${nume}`, async ({ page }) => {
    await page.setViewportSize(fereastra);
    await page.goto("/contact", { waitUntil: "networkidle" });
    const bara = page.getByRole("navigation", { name: "Navigare rapidă" });
    await expect(bara).toBeVisible();
    await expect(bara.getByRole("link")).toHaveCount(3);

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const sus = (await bara.boundingBox())!.y;
    const rand = (await page.locator("[data-subsol-sfarsit] > div").boundingBox())!;
    expect(rand.y + rand.height).toBeLessThanOrEqual(sus + 0.5);

    // focalizat cu tastatura, ultimul link din subsol stă deasupra barei
    await page.evaluate(() => window.scrollTo(0, 0));
    const ultimul = page.locator("footer nav a").last();
    await ultimul.focus();
    const loc = (await ultimul.boundingBox())!;
    expect(loc.y + loc.height).toBeLessThanOrEqual(sus + 0.5);
  });
}

test("pe ecran lat nu există bară de jos, iar antetul rămâne sus la derulare", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/contact", { waitUntil: "networkidle" });
  await expect(page.locator("[data-bara-jos]")).toBeHidden();
  await page.mouse.wheel(0, 600);
  await expect(page.locator("header")).toHaveAttribute("data-derulat", "");
  await expect.poll(async () => (await page.locator("header").boundingBox())!.y).toBe(0);
});

/** Scena de sus vine pe prima pagină în Task 11; aici regula ei, cu o scenă de probă. */
const puneScena = (page: Page) =>
  page.evaluate(() => {
    const scena = document.createElement("section");
    scena.dataset.locScena = "proba";
    scena.style.height = "600px";
    document.querySelector("[data-cadru-continut]")!.prepend(scena);
  });

test("peste scena de sus antetul n-are fond, iar lipit la derulare îl capătă", async ({ page }) => {
  await page.setViewportSize(desktop);
  await page.goto("/contact", { waitUntil: "networkidle" });
  const antet = page.locator("header");
  const plin = await antet.evaluate((e) => getComputedStyle(e).backgroundColor);
  // culoarea calculată a unui element fără fond are opacitatea zero
  const faraFond = /, 0\)$/;

  await puneScena(page);
  await expect(antet).toHaveCSS("background-color", faraFond);
  // scena urcă sub antet, pe toată lățimea
  const scena = (await page.locator("[data-loc-scena]").boundingBox())!;
  expect([scena.x, scena.y]).toEqual([0, (await antet.boundingBox())!.y]);
  expect(scena.width).toBe(await page.evaluate(() => document.documentElement.clientWidth));

  // cu panoul de categorii deschis, fondul revine
  await page.locator("header summary").click();
  await expect(antet).toHaveCSS("background-color", plin);
  await page.keyboard.press("Escape");
  await expect(antet).toHaveCSS("background-color", faraFond);

  await page.mouse.wheel(0, 500);
  await expect(antet).toHaveCSS("background-color", plin);
});

for (const latime of [360, 768, 1440]) {
  test(`antetul, conținutul și subsolul au aceeași margine la ${latime}px`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: 900 });
    await page.goto("/produse", { waitUntil: "networkidle" });
    const stanga = async (selector: string) => Math.round((await page.locator(selector).first().boundingBox())!.x);
    const sigla = await stanga("header a[data-nav]");
    expect(await stanga("main h1")).toBe(sigla);
    expect(await stanga("main ol li")).toBe(sigla);
    expect(await stanga("footer .cadru a")).toBe(sigla);
    expect(await stanga("[data-subsol-sfarsit] > div")).toBe(sigla);
  });
}

test("fiecare pagină interioară are firimituri cu legături reale", async ({ request }) => {
  for (const { cale } of toate) {
    if (cale === "/" || cale === "/design-system") continue;
    const html = await (await request.get(cale)).text();
    const urma = html.match(/<nav aria-label="Ești aici">([\s\S]*?)<\/nav>/)?.[1];
    expect(urma, cale).toBeDefined();
    expect(urma, cale).toMatch(/<a [^>]*href="\/"/);
    expect(urma, cale).toContain('aria-current="page"');
  }
});

test("vizitatorul nu vede valori necompletate", async ({ page }) => {
  await page.goto("/");
  // tot documentul: și meniurile închise, și adresele legăturilor
  const html = await page.locator("body").evaluate((body) => body.innerHTML);
  expect(html).not.toContain("COMPLETAT");
  expect(html).not.toContain("tel:");
});

test("contactele apar numai când sunt completate", () => {
  const gol = contacte({
    ...site,
    contact: { telefon: DE_COMPLETAT, email: "", program: DE_COMPLETAT, adresaPunctLucru: "" },
    retele: { facebook: DE_COMPLETAT, instagram: "", viber: "+373 00 000 000", telegram: "", whatsapp: "" },
  });
  expect([gol.telefon, gol.email, gol.program, gol.adresaPunctLucru]).toEqual([undefined, undefined, undefined, undefined]);
  // un număr scris la Viber nu e un link care se poate deschide
  expect(gol.retele).toEqual([]);

  const plin = contacte({
    ...site,
    contact: { telefon: "+373 (00) 000-000", email: "a@exemplu.test", program: "L–V 9–18", adresaPunctLucru: "" },
    retele: { ...site.retele, facebook: "https://exemplu.test/p", instagram: "", viber: "", telegram: "", whatsapp: "" },
  });
  expect(plin.telefon).toEqual({ text: "+373 (00) 000-000", href: "tel:+37300000000" });
  expect(plin.retele).toEqual([{ nume: "Facebook", href: "https://exemplu.test/p" }]);
});

test("pragul de livrare gratuită anunțat este adevărat", () => {
  const zona = (pragGratuit: number | null, implicita = false, nume = "A") => ({ nume, pragGratuit, implicita, esteTest: false });
  expect(alegePrag([])).toBeNull();
  expect(alegePrag([zona(null, true)])).toBeNull();
  expect(alegePrag([zona(30000, true), zona(30000)])).toEqual({ suma: 30000, zona: null, esteTest: false });
  // praguri diferite: se spune pentru care zonă este
  expect(alegePrag([zona(50000), zona(30000, true, "Centru")])).toEqual({ suma: 30000, zona: "Centru", esteTest: false });
  expect(alegePrag([zona(50000), zona(null, true)])).toBeNull();
});
