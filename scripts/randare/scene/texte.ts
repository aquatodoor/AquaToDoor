/** Textul de pe etichetele din randări. Nu conține o marcă. */
import type { TexteEticheta } from "../../../lib/3d/eticheta";

export const textEticheta = (volum: string): TexteEticheta => ({
  volum,
  fel: "apă potabilă",
  fontTitlu: "Literata",
  fontText: "Manrope",
});
