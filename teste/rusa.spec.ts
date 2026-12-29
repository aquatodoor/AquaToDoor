import { expect, test } from "@playwright/test";
import { rute, type DefinitieRuta } from "../config/rute.ts";
import { site } from "../config/site.ts";
import { potriveste } from "../lib/cautare.ts";
import { produsInLimba } from "../lib/date/traducere.ts";
import { localizeaza } from "../lib/seo/limbi.ts";

const absolut = (cale: string) => `https://${site.domeniu.principal}${cale === "/" ? "" : cale}`;
const fixe = Object.values(rute as Record<string, DefinitieRuta>).filter((r) => r.indexare && !r.cale.includes("["));
const antet = (html: string, rel: string) =>
  [...html.matchAll(new RegExp(`<link rel="${rel}"[^>]*>`, "g"))].map((m) => ({
    href: /href="([^"]*)"/.exec(m[0])![1],
    limba: /hrefLang="([^"]*)"/i.exec(m[0])?.[1],
  }));

test("fiecare pagină fixă /ru are perechea ei, canonical propriu și hreflang reciproc", async ({ request }) => {
  for (const { cale } of fixe) {
    const perechi = { ro: absolut(cale), ru: absolut(localizeaza(cale, "ru")), "x-default": absolut(cale) };
    for (const [limba, adresa] of [["ro", cale], ["ru", localizeaza(cale, "ru")]] as const) {
      const raspuns = await request.get(adresa, { maxRedirects: 0 });
      expect(raspuns.status(), adresa).toBe(200);
      const html = await raspuns.text();
      expect(html, adresa).toContain(`<html lang="${limba}"`);
      expect(antet(html, "canonical").map((l) => l.href), adresa).toEqual([perechi[limba]]);
      const alternative = antet(html, "alternate").filter((l) => l.limba);
      expect(Object.fromEntries(alternative.map((l) => [l.limba, l.href])), adresa).toEqual(perechi);
    }
  }
});

test("sitemap: ambele limbi, fiecare cu alternativele ei; datele netraduse rămân numai în română", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const adrese = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  for (const { cale } of fixe) expect(adrese).toContain(absolut(localizeaza(cale, "ru")));
  expect(adrese.filter((a) => /\/ru\/(produs|produse|oferte|blog)\//.test(a))).toEqual([]);
});

test("fără redirect după limba browserului; selectorul duce la perechea paginii", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ locale: "ru-RU", baseURL });
  const pagina = await context.newPage();
  await pagina.goto("/produse");
  expect(new URL(pagina.url()).pathname).toBe("/produse");
  await pagina.locator("[data-subsol] [data-selector-limba] a[hreflang=ru]").click();
  await expect(pagina).toHaveURL(/\/ru\/produse$/);
  await expect(pagina.locator("h1")).toHaveText("Все товары");
  // linkurile din pagină rămân în rusă
  const romanesti = await pagina.evaluate(() =>
    [...document.querySelectorAll("a[href^='/']")]
      .filter((a) => !a.closest("[data-selector-limba]"))
      .map((a) => a.getAttribute("href")!)
      .filter((h) => !/^\/(ru|media)([/?#]|$)/.test(h)),
  );
  expect(romanesti).toEqual([]);
  await context.close();
});

test("traducerea nepublicată sau incompletă nu apare", () => {
  const produs = { nume: "Apă", rezumat: "r", descriere: "d", imagini: [], intrebari: [], seo: null };
  const inRusa = (ru: object | null) => produsInLimba({ ...produs, ru } as never, "ru") as { nume: string; descriere: string } | null;
  expect(inRusa(null)).toBeNull();
  expect(inRusa({ publicat: false, nume: "Вода", rezumat: "р" })).toBeNull();
  expect(inRusa({ publicat: true, nume: "Вода", rezumat: " " })).toBeNull();
  expect(inRusa({ publicat: true, nume: "Вода", rezumat: "р", intrebari: [] })).toMatchObject({ nume: "Вода", descriere: "р" });
});

test("căutarea cu termen rusesc", () => {
  const gasit = potriveste("вода 9л");
  expect(gasit("Тестовая вода 9 l 9 litri 9 л")).toBe(true);
  expect(gasit("Тестовая вода 19 л")).toBe(false);
  expect(potriveste("9 литров")("Бутыль 9 l 9 litri 9 л")).toBe(true);
  expect(potriveste("бутылки")("Маленькие бутылки")).toBe(true);
  expect(potriveste("сок")("Тестовая вода")).toBe(false);
  // „й” și „ё” se descompun la fel în termen și în text
  expect(potriveste("маленький ёж")("Маленький ёж")).toBe(true);
});

test("adresele interne în rusă", () => {
  expect(localizeaza("/", "ru")).toBe("/ru");
  expect(localizeaza("/#x", "ru")).toBe("/ru#x");
  expect(localizeaza("/comanda/confirmare?c=a", "ru")).toBe("/ru/comanda/confirmare?c=a");
  for (const cale of ["/ru/produse", "/media/a.webp", "#x", "https://x.md", "/blog/rss.xml"]) expect(localizeaza(cale, "ru")).toBe(cale);
  expect(localizeaza("/produse", "ro")).toBe("/produse");
});
