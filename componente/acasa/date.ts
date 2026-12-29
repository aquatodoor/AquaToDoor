/** Ce folosesc mai multe secțiuni și lista de produse: prețul de acum, textele butonului, faptele comenzii. */
import type { Dictionar } from "@/dictionare/ro";
import { contacte } from "@/lib/contacte";
import type { ProdusLista } from "@/lib/date/in-limba";
import type { listaZone, pragLivrare } from "@/lib/date/zone";
import { formatLei } from "@/lib/preturi/format";

export type ProdusAcasa = ProdusLista & {
  /** Prețul unei bucăți acum, cu oferta activă; în bani. */
  pretAcum: number;
  oferta: string | null;
  /** Când se încheie oferta din `pretAcum`; în milisecunde. */
  expiraLa: number | null;
};

export const textAdauga = (dict: Dictionar) => ({ ...dict.componente.adauga, cantitate: dict.componente.cantitate });

export const textConfirmare = (dict: Dictionar) => ({
  titlu: dict.cos.adaugatTitlu,
  text: dict.cos.adaugatText,
  limitatTitlu: dict.cos.limitatTitlu,
  limitatText: dict.cos.limitatText,
});

export const cuPretAcum = (
  lista: ProdusLista[],
  preturi: Record<string, { pret: number; oferta: string | null; expiraLa: number | null }>,
): ProdusAcasa[] =>
  lista.map((p) => ({
    ...p,
    pretAcum: preturi[p.slug]?.pret ?? p.pret,
    oferta: preturi[p.slug]?.oferta ?? null,
    expiraLa: preturi[p.slug]?.expiraLa ?? null,
  }));

export type Zone = Awaited<ReturnType<typeof listaZone>>;
export type Prag = Awaited<ReturnType<typeof pragLivrare>>;

/** Ce se știe sigur despre comandă, lângă produse. */
export function fapteComanda(dict: Dictionar, zone: Zone, prag: Prag): { nume: string; valoare: string; href?: string }[] {
  const t = dict.acasa.rapida;
  const zona = zone.find((z) => z.implicita) ?? zone[0];
  const { telefon } = contacte();
  const test = zona?.esteTest ? ` (${dict.antet.deTest})` : "";
  return [
    ...(zona ? [{ nume: t.livrare, valoare: `${formatLei(zona.cost)} ${dict.componente.moneda}, ${zona.termen}${test}` }] : []),
    ...(prag && prag.suma > 0 ? [{ nume: t.gratuita, valoare: `${formatLei(prag.suma)} ${dict.componente.moneda}` }] : []),
    { nume: t.plata, valoare: t.plataValoare },
    ...(telefon ? [{ nume: t.telefon, valoare: telefon.text, href: telefon.href }] : []),
  ];
}
