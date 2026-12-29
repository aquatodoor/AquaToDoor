/** Ce a închis Task 23: adrese inventate, date personale în campanii, imagini din afară. */
import { expect, test } from "@playwright/test";
import { valoareCurata } from "../lib/analiza/adresa";
import { blocuri } from "../lib/blog/markdown";
import { costBucati } from "../lib/companii/calcul";

test("o adresă cu slug inventat primește 404 și când cererea se dă drept a aplicației", async ({ request }) => {
  for (const antete of [{ "sec-fetch-dest": "empty" }, { rsc: "1" }] as Record<string, string>[]) {
    const raspuns = await request.get("/produs/produs-inventat-de-test", { headers: antete, maxRedirects: 0 });
    expect(raspuns.status(), JSON.stringify(antete)).toBe(404);
  }
});

test("telefonul fără prefix și emailul codat de două ori nu trec în campanie", () => {
  for (const personal of ["069123456", "69123456", "22123456", "tel-79 123 456", "ana%40example.test", "ana%2540example.test"]) {
    expect(valoareCurata(personal), personal).toBeNull();
  }
  for (const campanie of ["vara-20261231", "promo-2026", "EAIaIQobChMI69123456abc"]) expect(valoareCurata(campanie)).toBe(campanie);
});

test("imaginile din articol sunt numai ale site-ului", () => {
  const tipuri = (text: string) => blocuri(text).map((b) => b.tip);
  expect(tipuri("![a](/media/a.webp)")).toEqual(["imagine"]);
  for (const src of ["//exemplu.test/a.png", "/\\exemplu.test/a.png"]) expect(tipuri(`![a](${src})`)).not.toContain("imagine");
});

test("calculatorul firmelor ține cont de „cumperi X, primești Y” și peste tabel", () => {
  // 2+1 gratis: trei bucăți costă cât două
  const totaluri = Array.from({ length: 99 }, (_, i) => (i + 1 - Math.floor((i + 1) / 3)) * 100);
  const pret = { totaluri, trepte: [{ deLa: 1, unitar: 100 }] };
  expect(costBucati(pret, 300)).toBe(20_000);
  expect(costBucati(pret, 301)).toBe(20_100);
});
