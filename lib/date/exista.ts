import "server-only";
/** Spune dacă o adresă cu slug are acum o pagină, cu aceleași citiri ca pagina ei. */
import { rute } from "@/config/rute";
import { getArticol, getCategorieBlog } from "./articole";
import { getCategorie } from "./categorii";
import { getOferta } from "./oferte";
import { getProdus } from "./produse";
import type { Limba } from "./traducere";

const prefix = (cale: string) => cale.slice(0, cale.indexOf("["));

// cel mai lung întâi: "/blog/categorie/" înaintea lui "/blog/"
const citiri = [
  [prefix(rute.categorieBlog.cale), getCategorieBlog],
  [prefix(rute.categorie.cale), getCategorie],
  [prefix(rute.produs.cale), getProdus],
  [prefix(rute.oferta.cale), getOferta],
  [prefix(rute.articol.cale), getArticol],
] as const;

export async function existaPagina(cale: string, limba: Limba = "ro"): Promise<boolean> {
  const gasit = citiri.find(([inceput]) => cale.startsWith(inceput));
  return gasit ? Boolean(await gasit[1](cale.slice(gasit[0].length), limba)) : true;
}
