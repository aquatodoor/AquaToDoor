/**
 * Fotografiile de produs din resurse/randari, randate cu Blender (Cycles) în decor
 * natural. Cere Blender 5.2, o placă video RTX și dosarul cu modele (README.md).
 *
 *   NATURA=C:/natura BLENDER=C:/blender/blender.exe node scripts/produse/randeaza.mts                toate
 *   BLENDER=... node scripts/produse/randeaza.mts produs-bidon --ciorna             una, mică și rapidă
 */
import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { culoriSigla } from "../../config/sigla.ts";
import { culoriHex } from "../../lib/culoare.ts";
import { deseneazaEtichete, dosarEtichete } from "./eticheta.mts";

const imagini: { nume: string; latime: number; inaltime: number; calitate?: number }[] = [
  ...["produs-bidon", "produs-bidon-pahar", "produs-bax", "produs-sticla-05", "produs-sticla-15"].map((nume) => ({
    nume,
    latime: 1000,
    inaltime: 1250,
  })),
  { nume: "oferta-birou", latime: 1500, inaltime: 1200 },
  { nume: "oferta-bidoane", latime: 1500, inaltime: 1200 },
  { nume: "banner-bax", latime: 2000, inaltime: 900, calitate: 86 },
  { nume: "banner-bidon", latime: 2000, inaltime: 900, calitate: 86 },
  { nume: "sanatate", latime: 1500, inaltime: 1200, calitate: 86 },
  { nume: "erou-inalt", latime: 1200, inaltime: 1500, calitate: 84 },
  { nume: "erou-lat", latime: 2800, inaltime: 1400, calitate: 82 },
  { nume: "erou-panoramic", latime: 3840, inaltime: 960, calitate: 82 },
  { nume: "pahar-gol", latime: 480, inaltime: 480 },
];

const argumente = process.argv.slice(2);
const ciorna = argumente.includes("--ciorna");
const cerute = argumente.filter((a) => !a.startsWith("--"));
const alese = imagini.filter((i) => !cerute.length || cerute.includes(i.nume));
if (!alese.length) {
  console.error(`Nume necunoscut. Există: ${imagini.map((i) => i.nume).join(", ")}`);
  process.exit(2);
}

const cale = (relativ: string) => fileURLToPath(new URL(relativ, import.meta.url));
const iesiri = cale("../../.date-locale/randare/iesiri/");
await mkdir(iesiri, { recursive: true });
await deseneazaEtichete();

const { NATURA } = process.env;
if (!NATURA && alese.some((i) => i.nume !== "pahar-gol")) throw new Error("Lipsește NATURA, dosarul cu modelele decorului (scripts/produse/README.md).");

for (const { nume, latime, inaltime, calitate = 86 } of alese) {
  const factor = ciorna ? 0.5 : 1;
  const png = join(iesiri, `${nume}.png`);
  const { status } = spawnSync(
    process.env.BLENDER ?? "blender",
    [
      ...["-b", "--factory-startup", "--python-exit-code", "1", "--python", cale("produs.py"), "--"],
      ...[`scena=${nume}`, `w=${latime * factor}`, `h=${inaltime * factor}`, `spp=${ciorna ? 110 : latime > 2500 ? 400 : 600}`],
      ...[`etichete=${dosarEtichete}`, `iesire=${png}`, `capac=${culoriSigla.capac}`, ...(nume === "pahar-gol" ? [] : [`natura=${NATURA}`])],
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  if (status !== 0) throw new Error(`Blender a eșuat la ${nume}.`);
  if (!ciorna) await sharp(png).removeAlpha().webp({ quality: calitate, effort: 6, smartSubsample: true }).toFile(cale(`../../resurse/randari/${nume}.webp`));
  // imaginea de distribuire pornește din scena de sus, cu ceață sub titlu; ImageResponse nu citește webp
  if (!ciorna && nume === "erou-lat") {
    const ceata = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><linearGradient id="c"><stop stop-color="${culoriHex().spuma}" stop-opacity=".95"/><stop offset=".45" stop-color="${culoriHex().spuma}" stop-opacity=".7"/><stop offset=".68" stop-color="${culoriHex().spuma}" stop-opacity="0"/></linearGradient><rect width="1200" height="630" fill="url(#c)"/></svg>`;
    const fundal = await sharp(png).removeAlpha().resize(1200, 630, { position: "bottom" }).toBuffer();
    await sharp(fundal).composite([{ input: Buffer.from(ceata) }]).jpeg({ quality: 86, mozjpeg: true }).toFile(cale("../../resurse/randari/og-fundal.jpg"));
  }
  console.log(nume);
}
