/**
 * Sigla pentru motoarele de căutare (`logo` din datele structurate): pătrată, pe
 * alb, mult peste cei 112 px ceruți de Google.
 */
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { cadre, siglaData } from "@/config/sigla";
import { culoriHex } from "@/lib/culoare";

const LATURA = 600;
const LATIME = 520;

async function png() {
  "use cache";
  cacheLife("max");

  const { latime, inaltime } = cadre.intreaga;
  const desen = new ImageResponse(
    (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%", backgroundColor: culoriHex().suprafata }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse desenează numai <img> */}
        <img src={siglaData()} width={LATIME} height={Math.round((LATIME * inaltime) / latime)} alt="" />
      </div>
    ),
    { width: LATURA, height: LATURA },
  );
  return new Uint8Array(await desen.arrayBuffer());
}

export async function GET() {
  return new Response(await png(), { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" } });
}
