/**
 * Imaginile de produs din resurse/randari, randate cu Blender (Cycles) pe o stâncă
 * scanată, cu o fotografie de lac în spate; dozatoarele stau într-o cameră. Cere Blender 5.2, o placă video RTX și dosarul cu modele (README.md).
 *
 *   NATURA=C:/natura BLENDER=C:/blender/blender.exe node scripts/produse/randeaza.mts                toate
 *   BLENDER=... node scripts/produse/randeaza.mts produs-bidon --ciorna             una, mică și rapidă
 */
import { spawnSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { culoriSigla } from "../../config/sigla.ts";
import { deseneazaEtichete, dosarEtichete } from "./eticheta.mts";
import { cuGranulatie } from "./granulatie.mts";

const imagini: { nume: string; latime: number; inaltime: number; calitate?: number }[] = [
  ...[
    ...["produs-bidon", "produs-bidon-6", "produs-bidon-19", "produs-bidon-pahar", "produs-bax"],
    ...["025", "033", "05", "075", "1", "15", "2"].map((litri) => `produs-sticla-${litri}`),
    ...["pompa-manuala", "pompa-electrica", "pahare", "dozator-podea", "dozator-masa"],
  ].map((nume) => ({ nume, latime: 1000, inaltime: 1250 })),
  { nume: "oferta-birou", latime: 1500, inaltime: 1200 },
  { nume: "oferta-bidoane", latime: 1500, inaltime: 1200 },
  { nume: "banner-bax", latime: 2000, inaltime: 900 },
  { nume: "banner-bidon", latime: 2000, inaltime: 900 },
  { nume: "sanatate", latime: 1500, inaltime: 1200 },
  { nume: "pahare-36-lat", latime: 1800, inaltime: 1200 },
  { nume: "pahare-36-inalt", latime: 1200, inaltime: 1500 },
  { nume: "pahar-gol", latime: 480, inaltime: 480 },
];

/** Pe fond de studio, fără decor. */
const inStudio = (nume: string) => nume === "pahar-gol";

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
if (!NATURA && alese.some((i) => !inStudio(i.nume))) throw new Error("Lipsește NATURA, dosarul cu modelele decorului (scripts/produse/README.md).");

for (const { nume, latime, inaltime, calitate = 82 } of alese) {
  const factor = ciorna ? 0.5 : 1;
  const png = join(iesiri, `${nume}.png`);
  const { status } = spawnSync(
    process.env.BLENDER ?? "blender",
    [
      ...["-b", "--factory-startup", "--python-exit-code", "1", "--python", cale("produs.py"), "--"],
      ...[`scena=${nume}`, `w=${latime * factor}`, `h=${inaltime * factor}`, `spp=${ciorna ? 110 : 500}`],
      ...[`etichete=${dosarEtichete}`, `iesire=${png}`, `capac=${culoriSigla.capac}`, ...(inStudio(nume) ? [] : [`natura=${NATURA}`])],
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  if (status !== 0) throw new Error(`Blender a eșuat la ${nume}.`);
  if (!ciorna) await (await cuGranulatie(png)).webp({ quality: calitate, effort: 6, smartSubsample: true }).toFile(cale(`../../resurse/randari/${nume}.webp`));
  console.log(nume);
}
