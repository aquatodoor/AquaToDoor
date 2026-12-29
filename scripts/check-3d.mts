/**
 * Straturile și filmele scenei animate trebuie să fie din aceeași randare și din
 * aceeași temă ca imaginile de pe site, și sub plafon.
 *
 *   npm run check:3d
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { amprentaTema } from "../lib/culoare.ts";

const randari = (nume: string) => fileURLToPath(new URL(`../resurse/randari/${nume}`, import.meta.url));
/** Plafonul din PROMPT.md pentru o resursă a scenei; la filme, pentru toate ale unui cadru de ecran. */
const PLAFON = 500 * 1024;

/** Un peisaj se încarcă numai când ajunge aproape de ecran. */
const PLAFON_PEISAJ = 900 * 1024;

const scena = JSON.parse(readFileSync(randari("erou-scena.json"), "utf8"));
const probleme: string[] = [];

/** Mărimea fișierului, 0 dacă lipsește. */
function marime(nume: string): number {
  const fisier = randari(nume);
  if (!existsSync(fisier)) {
    probleme.push(`lipsește ${nume}`);
    return 0;
  }
  return statSync(fisier).size;
}

if (scena.amprenta !== amprentaTema()) {
  probleme.push("Tema s-a schimbat după randare. Rulează: node scripts/randare/randeaza.mts erou");
}
const straturi = ["erou-caustice.webp", ...["lat", "panoramic", "inalt"].flatMap((c) => [`erou-${c}-masti.webp`, `erou-${c}-placa.webp`])];
for (const nume of straturi) if (marime(nume) > PLAFON) probleme.push(`${nume} depășește 500 KB`);

for (const cadru of ["lat", "inalt"]) {
  const stropi = scena.cadre[cadru]?.stropi;
  if (stropi?.length !== 2) probleme.push(`erou-scena.json: cadrului ${cadru} îi lipsesc stropii`);
  const total = marime(`erou-${cadru}-strop-0.mp4`) + marime(`erou-${cadru}-strop-1.mp4`);
  if (total > PLAFON) probleme.push(`filmele cadrului ${cadru} au ${Math.round(total / 1024)} KB, peste 500 KB`);
  else console.log(`Filmele cadrului ${cadru}: ${Math.round(total / 1024)} KB.`);
}

// peisajele: harta și filmul apei, pentru fiecare cadru de ecran
for (const peisaj of ["vale", "izvor", "lac"]) {
  for (const cadru of ["lat", "inalt"]) {
    const straturi = [`${peisaj}-${cadru}-harta.webp`, ...(peisaj === "lac" ? [] : [`${peisaj}-${cadru}-apa.mp4`])];
    const total = straturi.reduce((suma, nume) => suma + marime(`../peisaje/${nume}`), 0);
    if (total > PLAFON_PEISAJ) probleme.push(`peisajul ${peisaj}, cadrul ${cadru}: ${Math.round(total / 1024)} KB, peste plafon`);
    else console.log(`Peisajul ${peisaj}, cadrul ${cadru}: ${Math.round(total / 1024)} KB pe lângă fotografie.`);
  }
}

if (probleme.length) {
  for (const problema of probleme) console.error(`  - ${problema}`);
  process.exitCode = 1;
} else {
  console.log("Scena 3D: straturile și filmele sunt complete și corespund temei.");
}
