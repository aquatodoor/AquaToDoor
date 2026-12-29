/**
 * Fotografiile de produs din resurse/randari, randate cu Blender (Cycles). Cere
 * Blender 5.2 și o placă video RTX.
 *
 *   BLENDER=C:/blender/blender.exe node scripts/produse/randeaza.mts                toate
 *   BLENDER=... node scripts/produse/randeaza.mts produs-bidon --ciorna             una, mică și rapidă
 */
import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { culoriSigla } from "../../config/sigla.ts";
import { deseneazaEtichete, dosarEtichete } from "./eticheta.mts";

const imagini: { nume: string; latime: number; inaltime: number; calitate?: number }[] = [
  ...["produs-bidon", "produs-bidon-pahar", "produs-bax", "produs-sticla-05", "produs-sticla-15"].map((nume) => ({
    nume,
    latime: 1000,
    inaltime: 1250,
  })),
  { nume: "oferta-birou", latime: 1500, inaltime: 1200 },
  { nume: "oferta-bidoane", latime: 1500, inaltime: 1200 },
  { nume: "banner-bax", latime: 2000, inaltime: 900, calitate: 88 },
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

for (const { nume, latime, inaltime, calitate = 90 } of alese) {
  const factor = ciorna ? 0.5 : 1;
  const png = join(iesiri, `${nume}.png`);
  const { status } = spawnSync(
    process.env.BLENDER ?? "blender",
    [
      ...["-b", "--factory-startup", "--python-exit-code", "1", "--python", cale("produs.py"), "--"],
      ...[`scena=${nume}`, `w=${latime * factor}`, `h=${inaltime * factor}`, `spp=${ciorna ? 160 : 700}`],
      ...[`etichete=${dosarEtichete}`, `iesire=${png}`, `capac=${culoriSigla.capac}`],
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  if (status !== 0) throw new Error(`Blender a eșuat la ${nume}.`);
  if (!ciorna) await sharp(png).removeAlpha().webp({ quality: calitate, effort: 6, smartSubsample: true }).toFile(cale(`../../resurse/randari/${nume}.webp`));
  console.log(nume);
}
