/**
 * Straturile peisajelor (resurse/peisaje, din scripts/peisaje): harta scenei și,
 * unde apa curge, filmul ei. Fotografia vine din `<picture>`.
 */
import izvorInalt from "@/resurse/peisaje/izvor-inalt-harta.webp";
import izvorLat from "@/resurse/peisaje/izvor-lat-harta.webp";
import lacInalt from "@/resurse/peisaje/lac-inalt-harta.webp";
import lacLat from "@/resurse/peisaje/lac-lat-harta.webp";
import masuri from "@/resurse/peisaje/peisaje.json";
import valeInalt from "@/resurse/peisaje/vale-inalt-harta.webp";
import valeLat from "@/resurse/peisaje/vale-lat-harta.webp";

export type NumePeisaj = "vale" | "izvor" | "lac";
/** `subsol`: fâșia de apă de deasupra subsolului. Nu are straturi, numai undele din shader (APA). */
export type NumeScena = NumePeisaj | "subsol";
type Strat = {
  harta: string;
  /** Filmul apei și locul lui în cadru: x, y, lățime, înălțime, de la 0 la 1. */
  film?: { url: string; loc: readonly number[] };
};
export type Peisaj = {
  lat: Strat;
  inalt: Strat;
  /** Cât se mișcă primul plan față de fundal, din lățimea cadrului. */
  adancime: number;
  /** Sub această apropiere totul se mișcă la un loc, ca trunchiurile subțiri să nu se îndoaie pe cer. */
  fund: number;
  /** Tremurul frunzișului, umbrele norilor și undele lacului; 0 = deloc. */
  vant: number;
  nori: number;
  unde: number;
};

export const peisaje: Record<NumePeisaj, Peisaj> = {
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
