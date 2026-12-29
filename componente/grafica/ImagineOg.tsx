import { cadre, siglaData } from "@/config/sigla";
import { culoriHex } from "@/lib/culoare";

/*
 * Imaginile de distribuire. ImageResponse nu citește variabile CSS, deci culorile
 * vin în hex din temă; fotografiile sunt JPEG ca adrese `data:`.
 *
 * O schimbare de desen mărește VERSIUNE_DESEN din lib/seo/imagine-og.ts.
 */

const domeniu = { display: "flex", fontFamily: "Manrope", fontSize: 28 };
const LATIME_SIGLA = 340;

const Sigla = () => (
  // eslint-disable-next-line @next/next/no-img-element -- ImageResponse desenează numai <img>
  <img src={siglaData()} width={LATIME_SIGLA} height={Math.round((LATIME_SIGLA * cadre.intreaga.inaltime) / cadre.intreaga.latime)} alt="" />
);

function Titlu({ text, marime, culoare }: { text: string; marime: number; culoare: string }) {
  return (
    <div
      style={{
        display: "flex",
        marginTop: 32,
        fontFamily: "Literata",
        fontSize: marime,
        lineHeight: 1.12,
        letterSpacing: -1,
        textWrap: "balance",
        color: culoare,
      }}
    >
      {text}
    </div>
  );
}

/** Scena de sus, decupată la 1200 x 630, cu titlul paginii în cerul ei. */
export function ImagineOg({ titlu, semnatura, fundal }: { titlu: string; semnatura: string; fundal: string }) {
  const c = culoriHex();

  return (
    <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", backgroundColor: c.spuma }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse desenează numai <img> */}
      <img src={fundal} width={1200} height={630} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
      <div style={{ display: "flex", flexDirection: "column", width: 680, padding: "64px 0 0 72px" }}>
        <Sigla />
        <Titlu text={titlu} marime={titlu.length > 45 ? 56 : 68} culoare={c.ink} />
        <div style={{ ...domeniu, marginTop: 24, fontSize: 30, color: c.ink }}>{semnatura}</div>
      </div>
    </div>
  );
}

export const fotografieOg = { width: 560, height: 630 };

/** Pagina cu fotografie: textul pe alb, produsul pe toată înălțimea, în dreapta. */
export function ImagineOgFoto({
  titlu,
  detaliu,
  semnatura,
  foto,
}: {
  titlu: string;
  detaliu: string;
  semnatura: string;
  foto: string;
}) {
  const c = culoriHex();

  return (
    <div style={{ display: "flex", position: "relative", width: "100%", height: "100%", backgroundColor: c.suprafata }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse desenează numai <img> */}
      <img
        src={foto}
        width={fotografieOg.width}
        height={fotografieOg.height}
        alt=""
        style={{ position: "absolute", top: 0, right: 0 }}
      />
      {/* marginea fotografiei se topește în albul textului */}
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          right: fotografieOg.width - 160,
          width: 160,
          height: "100%",
          backgroundImage: `linear-gradient(90deg, ${c.suprafata}, ${c.suprafata}00)`,
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 640,
          padding: "64px 0 64px 72px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <Sigla />
          <Titlu text={titlu} marime={titlu.length > 45 ? 50 : 62} culoare={c.ink} />
          {detaliu && (
            <div style={{ display: "flex", marginTop: 28, fontFamily: "Manrope", fontSize: 32, lineHeight: 1.4, color: c.ink }}>
              {detaliu}
            </div>
          )}
        </div>
        <div style={{ ...domeniu, color: c.ink }}>{semnatura}</div>
      </div>
    </div>
  );
}
