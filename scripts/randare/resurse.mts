/**
 * Descarcă resursele randării în .date-locale/randare/ (nu intră în git).
 * Licențele sunt în docs/surse-imagini.md.
 *
 *   node scripts/randare/resurse.mts
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const dosarResurse = fileURLToPath(new URL("../../.date-locale/randare/", import.meta.url));

/** Poly Haven (CC0). */
const cer = "qwantani_morning_puresky";
const modele = ["namaqualand_boulder_05"];
const texturi = ["ganges_river_pebbles"];
/** Ponderile Open Image Denoise (Apache-2.0). */
const ponderi = "https://media.githubusercontent.com/media/RenderKit/oidn-weights/master/rt_hdr_alb_nrm.tza";

type Fisier = { url: string; md5?: string };

const antete = { "User-Agent": "randare-locala" };

async function json(url: string) {
  const raspuns = await fetch(url, { headers: antete });
  if (!raspuns.ok) throw new Error(`${url} -> ${raspuns.status}`);
  return raspuns.json();
}

async function descarca({ url, md5 }: Fisier, cale: string) {
  const tinta = join(dosarResurse, cale);
  const potrivit = async () => !md5 || createHash("md5").update(await readFile(tinta)).digest("hex") === md5;
  if (existsSync(tinta) && (await potrivit())) return;
  const raspuns = await fetch(url, { headers: antete });
  if (!raspuns.ok) throw new Error(`${url} -> ${raspuns.status}`);
  await mkdir(dirname(tinta), { recursive: true });
  await writeFile(tinta, Buffer.from(await raspuns.arrayBuffer()));
  if (!(await potrivit())) throw new Error(`Sumă de control greșită: ${cale}`);
  console.log(`descărcat ${cale}`);
}

export async function aduResurse() {
  const hdri = await json(`https://api.polyhaven.com/files/${cer}`);
  await descarca(hdri.hdri["2k"].hdr, "cer.hdr");

  for (const id of modele) {
    const { gltf } = await json(`https://api.polyhaven.com/files/${id}`);
    const set = gltf["2k"].gltf;
    await descarca(set, `${id}/model.gltf`);
    for (const [cale, fisier] of Object.entries(set.include as Record<string, Fisier>)) {
      // căile vin de la un serviciu extern: nu ies din dosarul modelului
      if (cale.includes("..")) throw new Error(`Cale nepermisă: ${cale}`);
      await descarca(fisier, `${id}/${cale}`);
    }
  }

  for (const id of texturi) {
    const fisiere = await json(`https://api.polyhaven.com/files/${id}`);
    await descarca(fisiere.Diffuse["2k"].jpg, `${id}/diffuse.jpg`);
    await descarca(fisiere.nor_gl["2k"].jpg, `${id}/normal.jpg`);
    await descarca(fisiere.Rough["2k"].jpg, `${id}/rough.jpg`);
    await descarca(fisiere.Displacement["2k"].jpg, `${id}/disp.jpg`);
  }

  await descarca({ url: ponderi }, "oidn/rt_hdr_alb_nrm.tza");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await aduResurse();
