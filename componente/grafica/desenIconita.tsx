/**
 * Iconița site-ului: inițiala în Literata peste o linie de nivel. Provizorie până
 * există un logo. Aceeași la toate mărimile; numai cadrul diferă.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { culoriHex } from "@/lib/culoare";

const literata = readFile(join(process.cwd(), "resurse/fonturi/literata-400.ttf"));

async function png(marime: number, rotunjit: boolean, continut: number) {
  "use cache";
  cacheLife("max");

  const c = culoriHex();
  const u = (marime / 512) * continut;
  const desen = new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          borderRadius: rotunjit ? (marime * 96) / 512 : 0,
          backgroundColor: c.primary,
        }}
      >
        <div style={{ display: "flex", fontFamily: "Literata", fontSize: 340 * u, lineHeight: 1, color: c.suprafata }}>A</div>
        <div style={{ display: "flex", width: 240 * u, height: 28 * u, marginTop: 8 * u, backgroundColor: c.secondary }} />
      </div>
    ),
    { width: marime, height: marime, fonts: [{ name: "Literata", data: await literata, weight: 400 }] },
  );
  return new Uint8Array(await desen.arrayBuffer());
}

/**
 * `rotunjit`: colțuri ca în fila browserului; telefoanele își taie singure
 * forma. `continut`: cât din latură ocupă desenul (pictograma „maskable” cere
 * o margine de siguranță). Octeții sunt în cache, deci rutele sunt statice.
 */
export async function iconita(marime: number, { rotunjit = true, continut = 1 } = {}) {
  return new Response(await png(marime, rotunjit, continut), {
    headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" },
  });
}
