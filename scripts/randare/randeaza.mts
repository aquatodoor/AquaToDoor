/**
 * Generează imaginile statice ale site-ului. Cere o placă video cu WebGPU.
 *
 *   node scripts/randare/randeaza.mts                 toate, la calitate finală
 *   node scripts/randare/randeaza.mts erou --ciorna   una, mică și rapidă
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { CADRE_AMORSA, CADRE_PE_SECUNDA, CADRE_STROP, CADRU_FOTO } from "../../lib/3d/secventa.ts";
import { amprentaTema } from "../../lib/culoare.ts";
import { deseneazaEtichete, dosarEtichete } from "../produse/eticheta.mts";
import { film } from "./filme.mts";
import { imagini } from "./lista.mts";
import { aduResurse, dosarResurse } from "./resurse.mts";
import { dosarIesiri, porneste } from "./server.mts";

const argumente = process.argv.slice(2);
const ciorna = argumente.includes("--ciorna");
/** Numai filmele stropilor, fără imaginile statice și straturile lor. */
const numaiFilme = argumente.includes("--filme");
/** Numai imaginile și straturile, fără filme. */
const faraFilme = argumente.includes("--fara-filme");
const imaginea = (nume: string) => imagini.find((i) => i.nume === nume)!;
type Cerere = Parameters<Window["randeaza"]>[0];
const cerute = argumente.filter((a) => !a.startsWith("--"));
const alese = imagini.filter((i) => !cerute.length || cerute.some((c) => i.nume === c || i.nume.startsWith(`${c}-`)));
if (!alese.length) {
  console.error(`Nume necunoscut. Există: ${imagini.map((i) => i.nume).join(", ")}`);
  process.exit(2);
}

await aduResurse();
await deseneazaEtichete();
// WebGPU nu primește texturi peste 8192 px
await sharp(join(dosarEtichete, "eticheta-9.png")).resize({ width: 5120 }).toFile(join(dosarEtichete, "eticheta-9-erou.png"));
const { server, url } = await porneste();
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-webgpu", "--enable-gpu", "--ignore-gpu-blocklist", "--force_high_performance_gpu", "--disable-gpu-watchdog"],
});
const tinta = fileURLToPath(new URL("../../resurse/randari/", import.meta.url));
await mkdir(tinta, { recursive: true });

async function pagina() {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("eroare în pagină:", e.message));
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && console.log(`[${m.type()}] ${m.text().slice(0, 600)}`));
  page.on("response", (r) => r.status() >= 400 && !r.url().endsWith("favicon.ico") && console.log(`[${r.status()}] ${r.url()}`));
  await page.goto(url);
  await page.waitForFunction(() => window.gataDeRandare, undefined, { timeout: 60_000 });
  return page;
}

/**
 * Straturile scenei animate: măștile (la jumătate de mărime), apa fără stropi
 * și fără caustice, harta luminii de pe fund și datele din erou-scena.json.
 */
async function straturi(cerere: Cerere, nume: string) {
  let page = await pagina();
  const { mesaj } = await page.evaluate((c) => window.randeaza({ ...c, strat: "masti" }), cerere);
  console.log(mesaj);
  await page.close();
  page = await pagina();
  console.log((await page.evaluate((c) => window.randeaza({ ...c, strat: "placa" }), cerere)).mesaj);
  await page.close();
  if (ciorna) return;

  await sharp(join(dosarIesiri, `${nume}-placa.png`))
    .removeAlpha()
    .webp({ quality: 82, effort: 6, smartSubsample: true })
    .toFile(join(tinta, `${nume}-placa.webp`));
  await sharp(join(dosarIesiri, `${nume}-masti.png`))
    .removeAlpha()
    .resize(Math.round(cerere.latime / 2), Math.round(cerere.inaltime / 2), { kernel: "linear" })
    .webp({ nearLossless: true, quality: 60, effort: 6 })
    .toFile(join(tinta, `${nume}-masti.webp`));
  await sharp(join(dosarIesiri, "erou-caustice.png"))
    .resize(768, 768)
    .grayscale()
    .webp({ quality: 72, effort: 6 })
    .toFile(join(tinta, "erou-caustice.webp"));
}

/**
 * Filmele stropilor. Cadrul panoramic privește aceeași scenă ca cel lat, numai
 * mai larg, deci le folosește pe ale lui.
 */
async function filme(cerere: Cerere, nume: string) {
  const scara = Number(process.env.SCARA ?? (ciorna ? 0.4 : nume === "erou-lat" ? 0.72 : 0.9));
  const cerereSecventa = {
    scena: cerere.scena,
    nume,
    latime: Math.round((imaginea(nume).latime * scara) / 2) * 2,
    inaltime: Math.round((imaginea(nume).inaltime * scara) / 2) * 2,
    esantioane: Number(process.env.SPP_FILM ?? (ciorna ? 48 : 200)),
    cadre: CADRE_STROP,
    pas: 1 / CADRE_PE_SECUNDA,
  };
  const start = Date.now();
  const page = await pagina();
  const { baza, zone, caderi, centre } = await page.evaluate((c) => window.pregatesteSecventa(c), cerereSecventa);
  console.log(`${nume}: zonele stropilor ${JSON.stringify(zone)}`);
  const cadre = process.env.CADRE_PROBA?.split(",").map(Number) ?? Array.from({ length: CADRE_STROP }, (_, i) => i);
  for (const k of cadre) {
    await page.evaluate((k) => window.cadruSecventa(k), k);
    if (k % 10 === 0 || cadre.length < 20) console.log(`${nume}: cadrul ${k}, ${((Date.now() - start) / 1000).toFixed(0)} s`);
  }
  await page.close();
  if (process.env.CADRE_PROBA) return;

  const dosarFilme = ciorna ? dosarIesiri : tinta;
  const parti = [];
  for (const [grup, [x, y]] of zone.entries()) {
    const fisier = join(dosarFilme, `${nume}-strop-${grup}.mp4`);
    // filmul de pe telefon are dreptunghiuri mai mari; amândouă trebuie să încapă în 500 KB
    const marime = await film(dosarIesiri, `sec-${nume}-${grup}`, fisier, Number(process.env.CRF ?? (nume === "erou-inalt" ? 27 : 25)));
    console.log(`${fisier}: ${marime.latime}x${marime.inaltime}, ${((await stat(fisier)).size / 1024).toFixed(0)} KB`);
    const { latime, inaltime } = cerereSecventa;
    parti.push({
      loc: [x / latime, y / inaltime, marime.latime / latime, marime.inaltime / inaltime],
      centru: centre[grup],
      // timpii sunt ai filmului, care începe din momentul fotografiei
      caderi: caderi
        .filter((c) => c.grup === grup && c.t < CADRE_STROP / CADRE_PE_SECUNDA)
        .map((c) => {
          // momentul în film: de la fotografie încolo; ce e înaintea ei vine după amorsă
          const cadru = c.t * CADRE_PE_SECUNDA - CADRU_FOTO;
          const inFilm = cadru >= 0 ? cadru : cadru + CADRE_STROP + CADRE_AMORSA;
          return [inFilm / CADRE_PE_SECUNDA, c.x, c.z, c.tarie].map((n) => Math.round(n * 1000) / 1000);
        })
        .sort((a, b) => a[0] - b[0]),
    });
  }
  if (ciorna) return;
  const fisier = join(tinta, "erou-scena.json");
  const scena = JSON.parse(await readFile(fisier, "utf8").catch(() => `{"cadre":{}}`));
  scena.amprenta = amprentaTema();
  scena.cadre[nume.replace("erou-", "")] = { baza, stropi: parti };
  delete scena.picaturiLat;
  delete scena.picaturiInalt;
  delete scena.cadre.panoramic;
  await writeFile(fisier, `${JSON.stringify(scena)}\n`);
}

try {
  for (const imagine of alese) {
    if (numaiFilme) {
      if (imagine.nume === "erou-lat" || imagine.nume === "erou-inalt") await filme({ ...imagine, latime: imagine.latime, inaltime: imagine.inaltime }, imagine.nume);
      continue;
    }
    const page = await pagina();
    const factor = ciorna ? 0.5 : 1;
    const cerere = {
      scena: imagine.scena,
      nume: imagine.nume,
      latime: Math.round(imagine.latime * factor),
      inaltime: Math.round(imagine.inaltime * factor),
      esantioane: ciorna ? Number(process.env.SPP ?? 200) : imagine.esantioane,
    };
    const { mesaj } = await page.evaluate((c) => window.randeaza(c), cerere);
    console.log(mesaj);
    await page.close();
    if (!ciorna) {
      await sharp(join(dosarIesiri, `${imagine.nume}.png`))
        .removeAlpha()
        .webp({ quality: imagine.calitate ?? 90, effort: 6, smartSubsample: true })
        .toFile(join(tinta, `${imagine.nume}.webp`));
    }
    // imaginea Open Graph pornește din scena de sus; ImageResponse nu citește webp
    if (!ciorna && imagine.nume === "erou-lat") {
      await sharp(join(dosarIesiri, `${imagine.nume}.png`))
        .removeAlpha()
        .resize(1200, 630, { position: "bottom" })
        .jpeg({ quality: 86, mozjpeg: true })
        .toFile(join(tinta, "og-fundal.jpg"));
    }
    // scena de sus are și straturile variantei animate
    if (imagine.scena.startsWith("erou-")) await straturi(cerere, imagine.nume);
    if (!faraFilme && (imagine.nume === "erou-lat" || imagine.nume === "erou-inalt")) await filme(cerere, imagine.nume);
  }
} finally {
  await browser.close();
  server.close();
}
console.log(`Gata. ${ciorna ? join(dosarResurse, "iesiri") : tinta}`);
