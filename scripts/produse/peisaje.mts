/**
 * Taie fotografiile din resurse/peisaje din originalele descărcate de pe Wikimedia
 * Commons (adrese și licențe: docs/surse-imagini.md).
 *
 *   node scripts/produse/peisaje.mts <dosar>    cu sherburne.jpg, cap-de-long.jpg și soca.jpg
 */
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const dosar = process.argv[2];
if (!dosar) throw new Error("Lipsește dosarul cu originalele.");

/** Decupajul e dat în părți din lățimea originalului, deci merge la orice mărime descărcată. */
const taieturi: { nume: string; original: string; stanga: number; sus: number; lat: number; raport: number; latime: number; calitate: number; contrast?: number }[] = [
  { nume: "lac-lat", original: "sherburne", stanga: 0.252, sus: 0, lat: 0.5039, raport: 2, latime: 2400, calitate: 82 },
  { nume: "lac-inalt", original: "sherburne", stanga: 0.3881, sus: 0, lat: 0.2015, raport: 0.8, latime: 1200, calitate: 82 },
  { nume: "vale-lat", original: "cap-de-long", stanga: 0, sus: 0.052, lat: 1, raport: 2, latime: 2400, calitate: 72 },
  { nume: "vale-inalt", original: "cap-de-long", stanga: 0.1823, sus: 0, lat: 0.4895, raport: 0.8, latime: 1200, calitate: 72 },
  { nume: "izvor-lat", original: "soca", stanga: 0, sus: 0.05, lat: 1, raport: 1.5, latime: 1800, calitate: 78, contrast: 1.12 },
  { nume: "izvor-inalt", original: "soca", stanga: 0.2, sus: 0, lat: 0.6, raport: 0.8, latime: 1200, calitate: 78, contrast: 1.12 },
];

for (const t of taieturi) {
  const original = sharp(join(dosar, `${t.original}.jpg`), { limitInputPixels: false });
  const { width } = await original.metadata();
  const [left, top, w] = [t.stanga, t.sus, t.lat].map((parte) => Math.round(parte * width));
  const { size } = await original
    .extract({ left, top, width: w, height: Math.floor(w / t.raport) })
    .resize(t.latime)
    // originalul e puțin cețos: contrast în jurul tonului mediu
    .linear(t.contrast ?? 1, t.contrast ? 128 * (1 - t.contrast) - 6 : 0)
    .modulate({ saturation: t.contrast ? 1.12 : 1 })
    .webp({ quality: t.calitate, effort: 6, smartSubsample: true })
    .toFile(fileURLToPath(new URL(`../../resurse/peisaje/${t.nume}.webp`, import.meta.url)));
  console.log(t.nume, `${Math.round(size / 1024)} KB`);
}
