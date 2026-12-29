import { expect, test } from "@playwright/test";
import { valideazaRetur } from "../lib/retur/formular.ts";

const cerere = {
  tip: "revocare",
  comanda: "nr. 1024",
  telefon: "069 123 456",
  nume: "Ion Test",
  email: "ion@example.test",
  produse: "2 bidoane",
  motiv: "",
};

test("cererea de retur: revocarea nu cere motiv, produsul deteriorat da", () => {
  expect(valideazaRetur(cerere).date).toMatchObject({ comandaNumar: 1024, telefon: "+37369123456" });
  expect(valideazaRetur({ ...cerere, tip: "deteriorat" }).erori).toEqual({ motiv: "motiv" });
  expect(Object.keys(valideazaRetur({}).erori!)).toEqual(["tip", "comanda", "telefon", "nume", "email", "produse"]);
});

test("formularul de retur: erori, apoi cerere trimisă", async ({ page }) => {
  await page.goto("/livrare-si-returnare");
  const trimite = page.getByRole("button", { name: "Trimite cererea" });
  await trimite.click();
  await expect(page.getByText("Verifică câmpurile marcate.")).toBeVisible();
  await page.getByLabel("Numărul comenzii").fill("999999");
  await page.getByLabel("Telefonul din comandă").fill("069 123 456");
  await page.getByLabel("Numele tău").fill("Ion Test");
  await page.getByLabel("Email").fill(`retur-${Date.now()}@example.test`);
  await page.getByLabel("Produsele și cantitatea").fill("2 bidoane de 9 litri");
  await trimite.click();
  await expect(page.getByText("Am primit cererea de retur pentru comanda nr. 999999.")).toBeVisible();
});

test("pagina arată zonele și nimic necompletat", async ({ page }) => {
  await page.goto("/livrare-si-returnare");
  const zone = page.locator("#zone ul").first().locator(":scope > li");
  expect(await zone.count()).toBeGreaterThan(0);
  await expect(page.locator("main")).not.toContainText("[DE COMPLETAT]");
});
