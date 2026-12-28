/**
 * Comanda și stocul, direct pe baza de test: aceeași funcție pe care o folosește
 * panoul (docs/arhitectura.md, 4.3).
 */
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { creeazaComanda, schimbaStareComanda, type DateComanda } from "../lib/date/tranzactii";
import { ziDeLivrare } from "./ajutor-panou";
import { envTest } from "./mediu-test";

const db = new PrismaClient({ datasourceUrl: envTest.DATABASE_URL });
test.afterAll(() => db.$disconnect());

/** Un produs numai al testului, nepublicat în listele altor teste după rulare. */
async function produs(stoc: number, extra: { componente?: { produsId: string; cantitate: number }[] } = {}) {
  const categorie = await db.categorie.findFirstOrThrow({ where: { slug: "apa-9-litri" } });
  const id = randomUUID().slice(0, 8);
  return db.produs.create({
    data: {
      slug: `comanda-${id}`,
      sku: `COMANDA-${id}`,
      tip: extra.componente ? "PACHET" : "SIMPLU",
      nume: `Produs pentru comandă ${id}`,
      rezumat: "test",
      descriere: "test",
      categorieId: categorie.id,
      volumMl: 9000,
      pret: 4000,
      stoc,
      publicat: true,
      esteTest: true,
      ...extra,
    },
  });
}

async function comanda(linii: DateComanda["linii"], cheie: string = randomUUID()): Promise<DateComanda> {
  const zona = await db.zonaLivrare.findFirstOrThrow({ where: { implicita: true } });
  return {
    linii,
    zonaId: zona.id,
    nume: "Client de test",
    telefon: "+37369000222",
    adresa: { localitate: "Localitate de test", strada: "Strada de test 2" },
    livrareData: ziDeLivrare(),
    livrareInterval: "09:00–18:00",
    metodaPlata: "NUMERAR_LA_LIVRARE",
    cheieIdempotenta: cheie,
    esteTest: true,
  };
}

const stoc = async (id: string) => (await db.produs.findUniqueOrThrow({ where: { id } })).stoc;
/** După test, produsul dispare din magazin, ca listele să rămână cum au fost. */
const ascunde = (ids: string[]) => db.produs.updateMany({ where: { id: { in: ids } }, data: { publicat: false } });

test("comenzi simultane nu vând mai mult decât este în stoc", async () => {
  const p = await produs(5);
  const rezultate = await Promise.allSettled(
    Array.from({ length: 8 }, async () => creeazaComanda(db, await comanda([{ produsId: p.id, cantitate: 1 }]))),
  );
  expect(rezultate.filter((r) => r.status === "fulfilled")).toHaveLength(5);
  for (const r of rezultate) if (r.status === "rejected") expect(String(r.reason)).toContain("stoc");
  expect(await stoc(p.id)).toBe(0);
  const comenzi = await db.comanda.findMany({ where: { linii: { some: { produsId: p.id } } } });
  expect(comenzi).toHaveLength(5);
  expect(new Set(comenzi.map((c) => c.numar)).size).toBe(5);
  await ascunde([p.id]);
});

test("aceeași trimitere de două ori face o singură comandă, cu prețul din baza de date", async () => {
  const p = await produs(10);
  const date = await comanda([{ produsId: p.id, cantitate: 2 }]);
  const [prima, aDoua] = await Promise.all([creeazaComanda(db, date), creeazaComanda(db, date)]);
  expect(aDoua.id).toBe(prima.id);
  expect(await stoc(p.id)).toBe(8);
  const zona = await db.zonaLivrare.findUniqueOrThrow({ where: { id: date.zonaId } });
  expect(prima.subtotal).toBe(8000);
  expect(prima.total).toBe(8000 - prima.reducere + zona.cost);
  await ascunde([p.id]);
});

test("comanda care nu încape întreagă în stoc nu scade nimic", async () => {
  const [a, b] = [await produs(10), await produs(1)];
  await expect(
    creeazaComanda(db, await comanda([{ produsId: a.id, cantitate: 2 }, { produsId: b.id, cantitate: 2 }])),
  ).rejects.toThrow("stoc");
  expect([await stoc(a.id), await stoc(b.id)]).toEqual([10, 1]);
  await ascunde([a.id, b.id]);
});

test("pachetul scade componentele, iar anularea le pune la loc", async () => {
  const componenta = await produs(6);
  const pachet = await produs(0, { componente: [{ produsId: componenta.id, cantitate: 3 }] });
  const c = await creeazaComanda(db, await comanda([{ produsId: pachet.id, cantitate: 2 }]));
  expect(await stoc(componenta.id)).toBe(0);
  await schimbaStareComanda(db, c.id, "ANULATA", {});
  expect(await stoc(componenta.id)).toBe(6);
  await expect(schimbaStareComanda(db, c.id, "ANULATA", {})).rejects.toThrow("stare");
  expect(await stoc(componenta.id)).toBe(6);
  await ascunde([componenta.id, pachet.id]);
});
