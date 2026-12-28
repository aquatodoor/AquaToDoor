/**
 * Din cadrele randate ale unui grup de stropi face filmul scenei animate:
 * sus culoarea, jos cât de opac e fiecare pixel (diferența față de același loc
 * fără stropi). H.264, că se decodează pe placa video în toate browserele.
 */
import { spawn } from "node:child_process";
import { join } from "node:path";
import sharp from "sharp";
import { CADRE_AMORSA, CADRE_STROP, CADRU_FOTO, CADRE_PE_SECUNDA } from "../../lib/3d/secventa.ts";

/** Rânduri libere între culoare și opacitate, ca filtrarea să nu le amestece. */
export const SPATIU = 16;

const lin = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const citeste = (fisier: string) => sharp(fisier).removeAlpha().raw().toBuffer({ resolveWithObject: true });

export async function film(dosar: string, baza: string, iesire: string, crf: number) {
  const { data: curat, info } = await citeste(join(dosar, `${baza}-curat.png`));
  const { width: w, height: h } = info;
  const total = h * 2 + SPATIU;

  const ffmpeg = spawn(
    "ffmpeg",
    [
      ...["-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${w}x${total}`],
      ...["-r", String(CADRE_PE_SECUNDA), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p"],
      ...["-c:v", "libx264", "-preset", "veryslow", "-tune", "film", "-crf", String(crf), "-profile:v", "main", "-g", "600"],
      // cadru-cheie acolo unde sare redarea în pauză, ca mutarea să fie imediată
      ...["-force_key_frames", `${(CADRE_STROP - CADRU_FOTO) / CADRE_PE_SECUNDA}`],
      ...["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-movflags", "+faststart", "-an", iesire],
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const gata = new Promise<void>((bine, rau) => {
    ffmpeg.on("error", rau);
    ffmpeg.on("close", (cod) => (cod === 0 ? bine() : rau(new Error(`ffmpeg: ${cod}`))));
  });

  const scrie = async (cadru: Buffer) => {
    if (!ffmpeg.stdin.write(cadru)) await new Promise((liber) => ffmpeg.stdin.once("drain", liber));
  };

  for (let i = 0; i < CADRE_STROP; i++) {
    const k = (CADRU_FOTO + i) % CADRE_STROP;
    const { data } = await citeste(join(dosar, `${baza}-${k}.png`));
    const diferenta = new Float32Array(w * h);
    for (let p = 0; p < w * h; p++) {
      const j = p * 3;
      diferenta[p] = Math.max(Math.abs(data[j] - curat[j]), Math.abs(data[j + 1] - curat[j + 1]), Math.abs(data[j + 2] - curat[j + 2]));
    }
    const cadru = Buffer.alloc(w * total * 3);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // media pe 3x3, ca zgomotul rămas după curățare să nu devină opacitate
        let suma = 0;
        let cate = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx;
            const yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
            suma += diferenta[yy * w + xx];
            cate++;
          }
        }
        // marginea dreptunghiului rămâne transparentă, ca să nu se vadă niciodată
        const margine = Math.min(1, Math.min(x, y, w - 1 - x, h - 1 - y) / 6);
        const alfa = lin(2.5, 13, suma / cate) * margine;
        const p = y * w + x;
        const sursa = alfa > 0.01 ? data : curat;
        cadru[p * 3] = sursa[p * 3];
        cadru[p * 3 + 1] = sursa[p * 3 + 1];
        cadru[p * 3 + 2] = sursa[p * 3 + 2];
        const jos = ((h + SPATIU + y) * w + x) * 3;
        cadru.fill(Math.round(alfa * 255), jos, jos + 3);
      }
    }
    // înaintea începutului stropului stă amorsa: același loc, fără nimic în aer
    if (k === 0) {
      const gol = Buffer.alloc(w * total * 3);
      curat.copy(gol);
      for (let n = 0; n < CADRE_AMORSA; n++) await scrie(gol);
    }
    await scrie(cadru);
  }
  ffmpeg.stdin.end();
  await gata;
  return { latime: w, inaltime: h };
}
