/** Textele coșului, adunate din dicționar pe server și trimise componentelor din browser. */
import type { Dictionar } from "@/dictionare/ro";

export function texteCos(dict: Dictionar) {
  const c = dict.componente;
  return {
    linie: {
      moneda: c.moneda,
      peBucata: dict.produs.peBucata,
      litru: c.card.litru,
      bucati: c.card.bucati,
      deTest: dict.antet.deTest,
      fotografie: dict.cos.fotografie,
    },
    sertar: {
      ...c.sertar,
      moneda: c.moneda,
      cantitate: c.cantitate,
      livrare: { ...c.livrare, moneda: c.moneda },
    },
    recomandare: {
      adauga: c.sertar.adaugaRecomandat,
      seAdauga: c.adauga.seAdauga,
      eroare: c.adauga.eroare,
      moneda: c.moneda,
      litru: c.card.litru,
      bucati: c.card.bucati,
      fotografie: dict.cos.fotografie,
    },
    pagina: { ...dict.cos.pagina, litri: dict.cos.litri },
  };
}

export type TexteCos = ReturnType<typeof texteCos>;
