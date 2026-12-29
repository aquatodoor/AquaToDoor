/**
 * Straturile scenelor animate (scena de sus și peisajele): harta și filmul apei
 * există pentru fiecare cadru de ecran și sunt sub plafon.
 *
 *   npm run check:3d
 */
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** O scenă se încarcă numai când ajunge aproape de ecran, pe lângă fotografia ei. */
const PLAFON = 900 * 1024;
const LAT_INALT = ["lat", "inalt"];
const scene = [
  { nume: "erou", dosar: "erou", cadre: [...LAT_INALT, "panoramic"], film: true },
  { nume: "vale", dosar: "peisaje", cadre: LAT_INALT, film: true },
  { nume: "izvor", dosar: "peisaje", cadre: LAT_INALT, film: true },
  { nume: "lac", dosar: "peisaje", cadre: LAT_INALT, film: false },
];
const probleme: string[] = [];

for (const { nume, dosar, cadre, film } of scene) {
  for (const cadru of cadre) {
    let total = 0;
    for (const strat of ["harta.webp", ...(film ? ["apa.mp4"] : [])]) {
      const fisier = `${nume}-${cadru}-${strat}`;
      const cale = fileURLToPath(new URL(`../resurse/${dosar}/${fisier}`, import.meta.url));
      if (existsSync(cale)) total += statSync(cale).size;
      else probleme.push(`lipsește ${fisier}`);
    }
    if (total > PLAFON) probleme.push(`scena ${nume}, cadrul ${cadru}: ${Math.round(total / 1024)} KB, peste plafon`);
    else console.log(`Scena ${nume}, cadrul ${cadru}: ${Math.round(total / 1024)} KB pe lângă fotografie.`);
  }
}

if (probleme.length) {
  for (const problema of probleme) console.error(`  - ${problema}`);
  process.exitCode = 1;
} else {
  console.log("Scenele animate: straturile și filmele sunt complete.");
}
