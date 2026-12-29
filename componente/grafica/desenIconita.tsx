/**
 * Iconița site-ului: semnul din siglă pe alb. Același desen la toate mărimile;
 * numai cadrul diferă.
 */
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { cadre, siglaData } from "@/config/sigla";
import { culoriHex } from "@/lib/culoare";

/** Cât din latură ocupă semnul, pe lățime. */
const LATIME = 0.84;

async function png(marime: number, rotunjit: boolean, continut: number) {
  "use cache";
  cacheLife("max");

  const latime = Math.round(marime * LATIME * continut);
  const desen = new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: "100%",
          height: "100%",
          borderRadius: rotunjit ? (marime * 96) / 512 : 0,
          backgroundColor: culoriHex().suprafata,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse desenează numai <img> */}
        <img src={siglaData("semn")} width={latime} height={Math.round((latime * cadre.semn.inaltime) / cadre.semn.latime)} alt="" />
      </div>
    ),
    { width: marime, height: marime },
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
