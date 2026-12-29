/**
 * Scena de sus: varianta statică și cea animată, ordinea încărcării, greutatea
 * codului 3D și curățenia la navigare. Rulează pe build-ul de test, unde
 * `?scena=3d` și `?scena=static` forțează varianta.
 */
import { gzipSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

// scenele din fișierul acesta rulează pe rând: mai multe deodată își împart
// placa grafică sau procesorul și se încurcă între ele
test.describe.configure({ mode: "default" });

/** Plafonul din PROMPT.md, Task 06. */
const PLAFON_GZIP = 300 * 1024;

/** Scena de sus; apa animată din subsol are testele ei în peisaj.spec.ts. */
const scena = (page: Page) => page.locator("[data-scena]:not([data-subsol] *)");

/** Adresele scripturilor cerute de pagină. */
function scripturi(page: Page) {
  const cerute = new Set<string>();
  page.on("request", (cerere) => cerere.resourceType() === "script" && cerute.add(cerere.url()));
  return cerute;
}

/** `cadenta=libera`: fără revenirea la fotografie din cauza vitezei, care are testul ei. */
async function animata(page: Page, cale = "/design-system?scena=3d&cadenta=libera") {
  await page.goto(cale);
  await expect(scena(page)).toHaveAttribute("data-scena", "animata", { timeout: 30_000 });
}

test("varianta statică: imaginea, fără pânză", async ({ page }) => {
  await page.goto("/design-system?scena=static", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await expect(scena(page)).toHaveAttribute("data-scena", "statica");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("[data-loc-scena] img")).toBeVisible();
});

for (const [nume, latime, inaltime] of [
  ["lat", 1440, 900],
  ["panoramic", 1920, 800],
  ["inalt", 390, 844],
] as const) {
  test(`scena animată acoperă exact imaginea, cadrul ${nume}`, async ({ page }) => {
    await page.setViewportSize({ width: latime, height: inaltime });
    const erori: string[] = [];
    page.on("console", (m) => m.type() === "error" && erori.push(m.text()));
    page.on("pageerror", (e) => erori.push(e.message));
    await animata(page);
    const img = await page.locator("[data-loc-scena] img").boundingBox();
    const panza = await scena(page).locator("canvas").boundingBox();
    for (const cheie of ["x", "y", "width", "height"] as const) {
      expect(Math.abs(img![cheie] - panza![cheie]), cheie).toBeLessThan(1.5);
    }
    expect(erori).toEqual([]);
  });
}

test("primul cadru animat este aproape fotografia", async ({ page }) => {
  const imagine = page.locator("[data-loc-scena] img");
  const pixeli = async () => sharp(await imagine.screenshot()).removeAlpha().raw().toBuffer();
  await page.goto("/design-system?scena=static", { waitUntil: "networkidle" });
  const foto = await pixeli();
  await page.goto("/design-system?scena=3d&cadenta=libera");
  // fără topire, ca pânza să se vadă întreagă de la primul cadru
  await page.addStyleTag({ content: "[data-scena]{transition:none!important}" });
  await expect(scena(page)).toHaveAttribute("data-scena", "animata", { timeout: 30_000 });
  const scenaVie = await pixeli();
  let suma = 0;
  for (let i = 0; i < foto.length; i++) suma += Math.abs(foto[i] - scenaVie[i]);
  // o pată albă sau neagră în apă ar duce media la zeci de trepte
  expect(suma / foto.length).toBeLessThan(6);
});

test("titlul și butonul sunt în HTML și vizibile fără JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/design-system");
  const erou = page.locator("[data-loc-scena]");
  await expect(erou.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(erou.getByRole("link").first()).toBeVisible();
  await expect(erou.locator("img")).toBeVisible();
  await context.close();
});

test("codul 3D vine separat, după pagină, sub 300 KB gzip", async ({ page, request }) => {
  const fara = scripturi(page);
  await page.goto("/design-system?scena=static", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  const deBaza = new Set(fara);

  const toate = scripturi(page);
  // cât timp codul 3D nu a sosit, titlul și butonul sunt deja pe ecran
  let elibereaza: () => void;
  const poarta = new Promise<void>((gata) => (elibereaza = gata));
  await page.route("**/_next/static/**/*.js", async (ruta) => {
    if (!deBaza.has(ruta.request().url())) await poarta;
    await ruta.continue();
  });
  await page.goto("/design-system?scena=3d");
  const erou = page.locator("[data-loc-scena]");
  await expect(erou.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(erou.getByRole("link").first()).toBeVisible();
  await expect(scena(page)).toHaveAttribute("data-scena", "statica");
  elibereaza!();
  await expect(scena(page)).toHaveAttribute("data-scena", "animata", { timeout: 30_000 });

  const in3d = [...toate].filter((url) => !deBaza.has(url));
  let total = 0;
  for (const url of in3d) total += gzipSync(await (await request.get(url)).body()).length;
  console.log(`JavaScript 3D: ${(total / 1024).toFixed(1)} KB gzip în ${in3d.length} fișiere`);
  expect(in3d.length).toBeGreaterThan(0);
  expect(total).toBeLessThan(PLAFON_GZIP);
});

test("cu mișcare redusă rămâne imaginea", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: "reduce", baseURL });
  const page = await context.newPage();
  await page.goto("/design-system", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await expect(page.locator("canvas")).toHaveCount(0);
  await context.close();
});

test("cu economisirea datelor rămâne imaginea", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { get: () => ({ saveData: true }) }));
  await page.goto("/design-system", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("fără WebGL rămâne imaginea, chiar și cerută", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, tip: string, ...rest: unknown[]) {
      return tip.startsWith("webgl") ? null : (original as (...a: unknown[]) => unknown).call(this, tip, ...rest);
    } as typeof original;
  });
  await page.goto("/design-system?scena=3d", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("[data-loc-scena] img")).toBeVisible();
});

test("pe un dispozitiv care nu ține pasul rămâne imaginea", async ({ page }) => {
  // fiecare cadru la 50 ms: cel mult 20 pe secundă
  await page.addInitScript(() => {
    window.requestAnimationFrame = (pas) => window.setTimeout(() => pas(performance.now()), 50);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
  });
  // aici revenirea pentru cadență rămâne pornită: ea este cea verificată
  await animata(page, "/design-system?scena=3d");
  await expect(scena(page).locator("canvas")).toHaveCount(0, { timeout: 30_000 });
  await expect(scena(page)).toHaveAttribute("data-scena", "statica");
  await expect(page.locator("[data-loc-scena] img")).toBeVisible();
});

test("în afara ecranului randarea se oprește", async ({ page }) => {
  await animata(page);
  await expect(scena(page)).toHaveAttribute("data-randare", "activa");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(scena(page)).toHaveAttribute("data-randare", "oprita");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(scena(page)).toHaveAttribute("data-randare", "activa");
});

test("la navigare repetată nu se adună contexte grafice", async ({ page }) => {
  await page.addInitScript(() => {
    const vii: WebGL2RenderingContext[] = [];
    // apa din subsolul paginii deschise are contextul ei; unul rămas de la o pagină închisă se numără
    const alSubsolului = (c: WebGL2RenderingContext) => {
      const panza = c.canvas as HTMLCanvasElement;
      return panza.isConnected && panza.closest("[data-subsol]") !== null;
    };
    Object.assign(window, { contexteVii: () => vii.filter((c) => !c.isContextLost() && !alSubsolului(c)).length });
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
      const context = (original as (...x: unknown[]) => unknown).apply(this, a);
      if (a[0] === "webgl2" && context && !vii.includes(context as WebGL2RenderingContext)) vii.push(context as WebGL2RenderingContext);
      return context;
    } as typeof original;
  });
  await animata(page);
  const vii = () => page.evaluate(() => (window as unknown as { contexteVii(): number }).contexteVii());
  const router = (cale: string) =>
    page.evaluate((c) => (window as unknown as { next: { router: { push(x: string): void } } }).next.router.push(c), cale);

  for (let i = 0; i < 4; i++) {
    await router("/contact");
    await expect(page).toHaveURL(/\/contact$/);
    await expect.poll(vii, { timeout: 10_000 }).toBe(0);
    await page.goBack();
    await expect(scena(page)).toHaveAttribute("data-scena", "animata", { timeout: 30_000 });
    await expect(scena(page).locator("canvas")).toHaveCount(1);
    await expect.poll(vii).toBe(1);
  }
});

/**
 * Momentul din film vine din ceasul paginii, nu de la decodor: pe un procesor
 * încărcat, filmul redat în software stă pe loc secunde întregi. Redarea,
 * pauza, viteza și mutarea rămân cele reale.
 */
async function ceasDeFilm(page: Page) {
  await page.addInitScript(() => {
    const media = HTMLMediaElement.prototype;
    const real = Object.getOwnPropertyDescriptor(media, "currentTime")!;
    const ceasuri = new WeakMap<HTMLMediaElement, { moment: number; citit: number; mergea: boolean }>();
    /** Aduce ceasul la zi; `mergea` ține minte dacă de la ultima citire filmul a rulat. */
    const ceas = (film: HTMLMediaElement) => {
      const acum = performance.now();
      const c = ceasuri.get(film) ?? { moment: 0, citit: acum, mergea: false };
      if (c.mergea) c.moment = (c.moment + ((acum - c.citit) / 1000) * film.playbackRate) % (film.duration || 2);
      c.citit = acum;
      c.mergea = !film.paused;
      ceasuri.set(film, c);
      return c;
    };
    Object.defineProperty(media, "currentTime", {
      configurable: true,
      get(this: HTMLMediaElement) {
        return ceas(this).moment;
      },
      set(this: HTMLMediaElement, v: number) {
        ceas(this).moment = v;
        real.set!.call(this, v);
      },
    });
    const { play, pause } = media;
    media.play = function (this: HTMLMediaElement) {
      ceas(this);
      const gata = play.call(this);
      ceas(this);
      return gata;
    };
    media.pause = function (this: HTMLMediaElement) {
      ceas(this);
      pause.call(this);
      ceas(this);
    };
  });
}

test("stropul cade, apa rămâne liniștită o vreme, apoi vine altul", async ({ page }) => {
  await ceasDeFilm(page);
  // aici contează ordinea stărilor, nu desenul: ecran mic și 10 cadre pe secundă,
  // ca randarea în software să nu ocupe procesorul întreg
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript(() => {
    window.requestAnimationFrame = (pas) => window.setTimeout(() => pas(performance.now()), 100);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
  });
  // stările se notează în pagină: pe un procesor încărcat, o întrebare din test poate sări peste una
  await page.addInitScript(() => {
    const note: string[] = [];
    Object.assign(window, { stariStropi: note });
    new MutationObserver((schimbari) => {
      for (const { target } of schimbari) {
        const stare = (target as Element).getAttribute("data-stropi");
        if (stare && stare !== note.at(-1)) note.push(stare);
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-stropi"] });
  });
  await animata(page);
  const note = () => page.evaluate(() => (window as unknown as { stariStropi: string[] }).stariStropi);
  await expect.poll(async () => (await note()).includes("pauza pauza"), { timeout: 10_000, intervals: [100] }).toBe(true);
  // pauzele sunt independente și de durată întâmplătoare: cel mult 7,5 s
  const dupaLiniste = async () => {
    const stari = await note();
    return stari.slice(stari.indexOf("pauza pauza") + 1).join(" ");
  };
  await expect.poll(dupaLiniste, { timeout: 12_000, intervals: [100] }).toContain("cade");
});

test("filmele stropilor vin numai cu scena animată și sunt sub 500 KB pe cadru de ecran", async ({ page, request }) => {
  const filme = new Set<string>();
  page.on("request", (cerere) => cerere.url().endsWith(".mp4") && filme.add(cerere.url()));
  await page.goto("/design-system?scena=static", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  expect(filme.size).toBe(0);
  await animata(page);
  expect(filme.size).toBe(2);
  let total = 0;
  for (const url of filme) total += (await (await request.get(url)).body()).length;
  console.log(`Filmele stropilor: ${(total / 1024).toFixed(0)} KB`);
  expect(total).toBeLessThan(500 * 1024);
});

test("dacă browserul nu redă singur filmele, rămâne imaginea", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException("refuzat", "NotAllowedError"));
  });
  await page.goto("/design-system?scena=3d", { waitUntil: "networkidle" });
  await page.waitForTimeout(3000);
  await expect(scena(page)).toHaveAttribute("data-scena", "statica");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("[data-loc-scena] img")).toBeVisible();
});

test("dacă redarea e refuzată după pornire, se revine la imagine, nu rămâne un strop înghețat", async ({ page }) => {
  await ceasDeFilm(page);
  // trec redările de la încărcare și de la pornire; reluarea de după pauză e refuzată
  await page.addInitScript(() => {
    const { play } = HTMLMediaElement.prototype;
    const cereri = new WeakMap<HTMLMediaElement, number>();
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      cereri.set(this, (cereri.get(this) ?? 0) + 1);
      return cereri.get(this)! > 2 ? Promise.reject(new DOMException("refuzat", "NotAllowedError")) : play.call(this);
    };
  });
  await animata(page);
  await expect(scena(page)).toHaveAttribute("data-scena", "statica", { timeout: 25_000 });
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.locator("[data-loc-scena] img")).toBeVisible();
});
