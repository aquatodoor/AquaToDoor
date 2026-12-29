/** Calculul comenzii: reducerile nu se adună, pragul de livrare gratuită, garanțiile. */
import { expect, test } from "@playwright/test";
import { calculeazaCos, type OfertaCalcul } from "../lib/preturi/calcul";

const produs = { id: "a", pret: 5000, garantie: 1000, reduceriCantitate: [{ deLa: 5, procent: 10 }] };
const produse = new Map([[produs.id, produs]]);
const zona = { cost: 3000, pragGratuit: 16_000 };
const oferta: OfertaCalcul = { id: "o", nume: "O", tip: "PROCENT", valoare: 20, cumperi: null, primesti: null, produseIds: ["a"] };
const cos = (cantitate: number, restul: Partial<Parameters<typeof calculeazaCos>[0]> = {}) =>
  calculeazaCos({ linii: [{ produsId: "a", cantitate }], produse, zona, ...restul });

test("garanția intră în total, dar nu în pragul de livrare gratuită", () => {
  expect(cos(3)).toMatchObject({ subtotal: 15_000, garantii: 3000, costLivrare: 3000, total: 21_000, livrareGratuita: false });
  expect(cos(4)).toMatchObject({ subtotal: 20_000, garantii: 4000, costLivrare: 0, total: 24_000, livrareGratuita: true });
});

test("o bucată primește o singură reducere, cea mai bună", () => {
  expect(cos(5).linii[0].pretUnitar).toBe(4500);
  expect(cos(5, { oferte: [oferta] }).linii[0].pretUnitar).toBe(4000);
  const firma = { reducereProcent: 5, preturiNegociate: [{ produsId: "a", pret: 4200 }] };
  expect(cos(5, { firma }).linii[0].pretUnitar).toBe(4200);
  expect(cos(5, { firma, oferte: [oferta] }).linii[0].pretUnitar).toBe(4000);
});

test("pragul se socotește după reducere", () => {
  expect(cos(4, { oferte: [{ ...oferta, valoare: 25 }] })).toMatchObject({ subtotal: 15_000, costLivrare: 3000 });
});

test("același produs pe două rânduri se adună", () => {
  const calcul = calculeazaCos({ linii: [{ produsId: "a", cantitate: 2 }, { produsId: "a", cantitate: 3 }], produse, zona });
  expect(calcul.linii).toHaveLength(1);
  expect(calcul.linii[0]).toMatchObject({ cantitate: 5, pretUnitar: 4500 });
});

test("fără zonă nu se adaugă livrare, iar o cantitate greșită e refuzată", () => {
  expect(cos(1, { zona: null })).toMatchObject({ costLivrare: 0, total: 6000 });
  expect(() => cos(0)).toThrow();
  expect(() => cos(1.5)).toThrow();
});
