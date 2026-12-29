import "server-only";
/**
 * Căutarea din magazin, peste listele deja puse în cache: catalogul e mic, deci
 * nu e nevoie de un index separat. Diacriticele nu contează.
 */
import { rute } from "@/config/rute";
import { formatLitri } from "@/lib/preturi/format";
import { potriveste } from "@/lib/cautare";
import { listaArticole } from "./articole";
import { listaCategorii } from "./categorii";
import { listaOferte } from "./oferte";
import { listaProduse } from "./produse";
import type { Limba } from "./traducere";

export async function cauta(termen: string, limba: Limba = "ro") {
  const [produse, categorii, oferte, articole] = await Promise.all([
    listaProduse(undefined, limba),
    listaCategorii(limba),
    listaOferte(limba),
    listaArticole(undefined, limba),
  ]);
  const gasit = potriveste(termen);
  // „apă 9 l” găsește și un produs al cărui nume nu spune „apă”, dar categoria da
  const categoria = new Map<string, string>();
  await Promise.all(
    categorii.map(async (c) => (await listaProduse(c.slug, limba)).forEach((p) => categoria.set(p.slug, c.nume))),
  );
  return {
    produse: produse.filter((p) =>
      gasit(`${p.nume} ${categoria.get(p.slug) ?? ""} ${p.volumMl ? `${formatLitri(p.volumMl)} l ${formatLitri(p.volumMl)} litri ${formatLitri(p.volumMl)} л` : ""}`),
    ),
    categorii: categorii.filter((c) => gasit(c.nume)).map((c) => ({ href: `${rute.produse.cale}/${c.slug}`, text: c.nume })),
    oferte: oferte
      .filter((o) => gasit(`${o.nume} ${o.include.join(" ")}`))
      .map((o) => ({ href: `${rute.oferte.cale}/${o.slug}`, text: o.nume })),
    articole: articole.filter((a) => gasit(a.titlu)).map((a) => ({ href: `${rute.blog.cale}/${a.slug}`, text: a.titlu })),
  };
}
