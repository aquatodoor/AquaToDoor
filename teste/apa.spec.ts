/** Filmul apei de pe prima pagină (componente/magazin/ApaVie.tsx). */
import { expect, test } from "@playwright/test";

for (const [nume, width, height, film] of [["telefon", 390, 844, "apa-inalt"], ["calculator", 1440, 900, "apa-lat"], ["ecran lat", 2560, 1100, "apa-panoramic"]] as const) {
  test(`apa se mișcă, exact peste fotografie: ${nume}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const video = page.locator("[data-apa]");
    await expect(video).toHaveAttribute("src", new RegExp(film));
    await expect(video).toHaveCSS("opacity", "1", { timeout: 15_000 });
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(0.1);
    const locuri = await video.evaluate((v) => {
      const loc = (e: Element) => { const { x, y, width: w, height: h } = e.getBoundingClientRect(); return [x, y, w, h].map(Math.round); };
      return [loc(v), loc(v.closest("section")!.querySelector("img")!)];
    });
    expect(locuri[0]).toEqual(locuri[1]);
  });
}

test("cine cere mișcare redusă vede numai fotografia, fără să descarce filmul", async ({ page }) => {
  const filme: string[] = [];
  page.on("request", (r) => r.url().includes(".mp4") && filme.push(r.url()));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("[data-apa]")).toHaveCSS("opacity", "0");
  expect(filme).toEqual([]);
});

test("telefonul pe economisire de baterie: apa pornește la prima atingere", async ({ page }) => {
  // ca pe iPhone: `play()` e refuzat până la o atingere
  await page.addInitScript(() => {
    const porneste = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      return navigator.userActivation.hasBeenActive ? porneste.call(this) : Promise.reject(new DOMException("", "NotAllowedError"));
    };
  });
  await page.goto("/");
  const video = page.locator("[data-apa]");
  await expect(video).toHaveAttribute("src", /apa-/);
  await expect(video).toHaveCSS("opacity", "0");
  await page.locator("h1").click();
  await expect(video).toHaveCSS("opacity", "1", { timeout: 15_000 });
});
