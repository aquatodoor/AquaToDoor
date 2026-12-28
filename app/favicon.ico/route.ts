/**
 * /favicon.ico, cerut de browsere și de unii roboți fără să citească pagina.
 * Se desenează din temă, ca restul iconițelor: un fișier ICO cu trei PNG-uri.
 */
import { cacheLife } from "next/cache";
import sharp from "sharp";
import { iconita } from "@/componente/grafica/desenIconita";

const marimi = [16, 32, 48];

async function fisierIco() {
  "use cache";
  cacheLife("max");

  const mare = Buffer.from(await (await iconita(256)).arrayBuffer());
  const imagini = await Promise.all(marimi.map((m) => sharp(mare).resize(m, m).png().toBuffer()));

  // antetul ICO, apoi câte o intrare de 16 octeți pentru fiecare imagine
  const antet = Buffer.alloc(6 + 16 * imagini.length);
  antet.writeUInt16LE(1, 2);
  antet.writeUInt16LE(imagini.length, 4);
  let deplasare = antet.length;
  imagini.forEach((png, i) => {
    const baza = 6 + 16 * i;
    antet.writeUInt8(marimi[i], baza);
    antet.writeUInt8(marimi[i], baza + 1);
    antet.writeUInt16LE(1, baza + 4);
    antet.writeUInt16LE(32, baza + 6);
    antet.writeUInt32LE(png.length, baza + 8);
    antet.writeUInt32LE(deplasare, baza + 12);
    deplasare += png.length;
  });
  return new Uint8Array(Buffer.concat([antet, ...imagini]));
}

export async function GET() {
  return new Response(await fisierIco(), {
    headers: { "content-type": "image/x-icon", "cache-control": "public, max-age=86400" },
  });
}
