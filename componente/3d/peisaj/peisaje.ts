/**
 * Straturile scenelor (resurse/peisaje, resurse/erou): harta scenei și, unde apa curge, filmul ei. Fotografia vine din `<picture>`.
 */
import erouInalt from "@/resurse/erou/erou-inalt-harta.webp";
import erouLat from "@/resurse/erou/erou-lat-harta.webp";
import erouPanoramic from "@/resurse/erou/erou-panoramic-harta.webp";
import masuriErou from "@/resurse/erou/erou.json";
import izvorInalt from "@/resurse/peisaje/izvor-inalt-harta.webp";
import izvorLat from "@/resurse/peisaje/izvor-lat-harta.webp";
import lacInalt from "@/resurse/peisaje/lac-inalt-harta.webp";
import lacLat from "@/resurse/peisaje/lac-lat-harta.webp";
import masuri from "@/resurse/peisaje/peisaje.json";
import valeInalt from "@/resurse/peisaje/vale-inalt-harta.webp";
import valeLat from "@/resurse/peisaje/vale-lat-harta.webp";

export type NumePeisaj = "vale" | "izvor" | "lac";
/** `erou`: scena de sus, cu bidonul pe stâncă (scripts/produse). */
/** `subsol`: fâșia de apă de deasupra subsolului. Nu are straturi, numai undele din shader (APA). */
export type NumeScena = NumePeisaj | "erou" | "subsol";
type Strat = {
  harta: string;
  /** Filmul apei și locul lui în cadru: x, y, lățime, înălțime, de la 0 la 1. */
  film?: { url: string; loc: readonly number[] };
};
export type Peisaj = {
  lat: Strat;
  inalt: Strat;
  /** Pentru ferestrele foarte late, unde pagina arată cadrul 4:1. */
  panoramic?: Strat;
  /** Cât se mișcă primul plan față de fundal, din lățimea cadrului. */
  adancime: number;
  /** Sub această apropiere totul se mișcă la un loc, ca trunchiurile subțiri să nu se îndoaie pe cer. */
  fund: number;
  /** Tremurul frunzișului, umbrele norilor și undele lacului; 0 = deloc. */
  vant: number;
  nori: number;
  unde: number;
};

export const peisaje: Record<Exclude<NumeScena, "subsol">, Peisaj> = {
  erou: {
    lat: { harta: erouLat.src, film: { url: new URL("../../../resurse/erou/erou-lat-apa.mp4", import.meta.url).href, loc: masuriErou.lat } },
    inalt: { harta: erouInalt.src, film: { url: new URL("../../../resurse/erou/erou-inalt-apa.mp4", import.meta.url).href, loc: masuriErou.inalt } },
    panoramic: {
      harta: erouPanoramic.src,
      film: { url: new URL("../../../resurse/erou/erou-panoramic-apa.mp4", import.meta.url).href, loc: masuriErou.panoramic },
    },
    adancime: 0.014,
    fund: 0,
    vant: 0.7,
    nori: 0,
    unde: 0.3,
  },
  vale: {
    lat: { harta: valeLat.src, film: { url: new URL("../../../resurse/peisaje/vale-lat-apa.mp4", import.meta.url).href, loc: masuri.vale.lat } },
    inalt: { harta: valeInalt.src, film: { url: new URL("../../../resurse/peisaje/vale-inalt-apa.mp4", import.meta.url).href, loc: masuri.vale.inalt } },
    adancime: 0.022,
    fund: 0,
    vant: 1,
    nori: 0.2,
    unde: 0,
  },
  izvor: {
    lat: { harta: izvorLat.src, film: { url: new URL("../../../resurse/peisaje/izvor-lat-apa.mp4", import.meta.url).href, loc: masuri.izvor.lat } },
    inalt: { harta: izvorInalt.src, film: { url: new URL("../../../resurse/peisaje/izvor-inalt-apa.mp4", import.meta.url).href, loc: masuri.izvor.inalt } },
    adancime: 0.024,
    fund: 0.32,
    vant: 1.2,
    nori: 0,
    unde: 0,
  },
  lac: {
    lat: { harta: lacLat.src },
    inalt: { harta: lacInalt.src },
    adancime: 0.018,
    fund: 0,
    vant: 0.8,
    nori: 0.22,
    unde: 1,
  },
};
