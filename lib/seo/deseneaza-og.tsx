/**
 * Desenul imaginilor Open Graph, comun rutelor /og (docs/arhitectura.md, 3.2).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { fotografieOg, ImagineOg, ImagineOgFoto } from "@/componente/grafica/ImagineOg";
import { site } from "@/config/site";
import { dimensiuneOg } from "@/lib/seo/imagine-og";
import type { ContinutOg } from "@/lib/seo/og-continut";
import { taie } from "@/lib/seo/text";
import { citesteFisier } from "@/lib/stocare";

/**
 * Fonturile site-ului, reduse la latină cu diacritice și chirilică (docs/design.md).
 * ImageResponse nu citește next/font și nu acceptă fonturi variabile sau woff2.
 */
const font = async (fisier: string, name: string, weight: 400 | 500) => ({
  name,
  weight,
  data: await readFile(join(process.cwd(), "resurse/fonturi", fisier)),
});

const fonturi = Promise.all([font("literata-400.ttf", "Literata", 400), font("manrope-500.ttf", "Manrope", 500)]);

const caData = (jpeg: Buffer) => `data:image/jpeg;base64,${jpeg.toString("base64")}`;

/** Scena de sus, decupată la 1200 x 630 de scripts/produse. ImageResponse nu citește webp. */
const fundal = readFile(join(process.cwd(), "resurse/randari/og-fundal.jpg")).then(caData);

/** O fotografie din stocare, decupată la mărimea cerută; `null` dacă lipsește. */
async function fotografie(cheie: string | null, marime: { width: number; height: number }) {
  const fisier = cheie ? await citesteFisier(cheie) : null;
  if (!fisier) return null;
  return sharp(fisier.continut).resize(marime.width, marime.height, { fit: "cover" }).jpeg({ quality: 92 }).toBuffer();
}

/** Culorile rămân exacte: fără subeșantionarea culorii. */
const caJpeg = (imagine: Buffer) =>
  sharp(imagine).jpeg({ quality: 88, chromaSubsampling: "4:4:4", mozjpeg: true }).toBuffer();

/**
 * PNG-ul de la ImageResponse, cu o fotografie în fundal, cântărește peste 600 KB; ca JPEG, sub 110 KB.
 * Funcția e pusă în cache după conținut: altfel pasul prin sharp scoate ruta din prerandare și
 * fiecare cerere ar redesena imaginea.
 */
export async function imagineJpeg({ titlu, detaliu, foto, proprie }: ContinutOg) {
  "use cache";
  cacheLife("max");

  // imaginea încărcată din panou anume pentru distribuire se folosește ca atare
  const aleasa = await fotografie(proprie, dimensiuneOg);
  if (aleasa) return new Uint8Array(await caJpeg(aleasa));

  const comune = { titlu: taie(titlu, 70), semnatura: site.domeniu.principal };
  const alaturi = await fotografie(foto, fotografieOg);
  const desen = new ImageResponse(
    alaturi ? (
      <ImagineOgFoto {...comune} detaliu={taie(detaliu, 90)} foto={caData(alaturi)} />
    ) : (
      <ImagineOg {...comune} fundal={await fundal} />
    ),
    { ...dimensiuneOg, fonts: await fonturi },
  );
  return new Uint8Array(await caJpeg(Buffer.from(await desen.arrayBuffer())));
}

/**
 * Adresa din metadata conține amprenta conținutului, deci o imagine schimbată
 * are altă adresă. Fără `immutable`: o adresă cerută fără amprentă sau veche se
 * reîmprospătează în cel mult o zi.
 */
export async function raspunsOg(continut: ContinutOg) {
  return new Response(await imagineJpeg(continut), {
    headers: {
      "content-type": "image/jpeg",
      "cache-control": "public, no-transform, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
