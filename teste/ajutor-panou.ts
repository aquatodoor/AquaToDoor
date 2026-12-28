/** Ce au în comun testele panoului: intrarea și o zi în care zona de test livrează. */
import { expect, type Locator, type Page } from "@playwright/test";
import { pentruCampData } from "../lib/timp";
import { PAROLA_TEST } from "./mediu-test";

export async function intra(page: Page, email: string, parola = PAROLA_TEST) {
  await page.goto("/panou/intrare");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Parola").fill(parola);
  await page.getByRole("button", { name: "Intră" }).click();
}

export async function intraCa(page: Page, rol: "admin" | "editor" | "operator") {
  await intra(page, `${rol}@example.test`);
  await expect(page.getByRole("heading", { level: 1, name: /^Bună,/ })).toBeVisible();
}

/**
 * Ce se scrie într-un câmp înainte de hidratare se pierde sau se lipește de
 * valoarea veche. React pune `__reactProps` pe element când îl preia.
 */
export async function hidratat(camp: Locator) {
  await expect.poll(() => camp.evaluate((e) => Object.keys(e).some((k) => k.startsWith("__reactProps")))).toBe(true);
}

/** Ziua săptămânii la Chișinău, 1 = luni ... 7 = duminică. */
const ziuaSaptamanii = (data: Date) => new Date(`${pentruCampData(data)}T12:00:00Z`).getUTCDay() || 7;

/** Prima zi de peste cel puțin `peste` zile care cade în `zile`. */
export function urmatoarea(zile: number[], peste = 1) {
  let data = new Date(Date.now() + peste * 86_400_000);
  while (!zile.includes(ziuaSaptamanii(data))) data = new Date(data.getTime() + 86_400_000);
  return data;
}

/** Zona din datele de test livrează de luni până sâmbătă. */
export const ziDeLivrare = (peste = 1) => urmatoarea([1, 2, 3, 4, 5, 6], peste);
