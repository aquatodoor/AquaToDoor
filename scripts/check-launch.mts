/**
 * Eșuează cât timp site-ul nu poate fi lansat: valori [DE COMPLETAT] în
 * config/site.ts sau înregistrări marcate `esteTest`, în orice colecție a bazei
 * de date. `npm run build` nu depinde de acest script.
 */
import { Prisma, type PrismaClient } from "@prisma/client";
import { DE_COMPLETAT, site } from "../config/site.ts";
import { asiguraBaza, cuClient, incarcaMediu } from "./baza.mts";

function campuriNecompletate(valoare: unknown, cale: string): string[] {
  if (typeof valoare === "string") return valoare.includes(DE_COMPLETAT) ? [cale] : [];
  if (typeof valoare !== "object" || valoare === null) return [];
  return Object.entries(valoare).flatMap(([cheie, copil]) =>
    campuriNecompletate(copil, `${cale}.${cheie}`),
  );
}

async function dateDeTest(db: PrismaClient) {
  const modele = Prisma.dmmf.datamodel.models.filter((m) => m.fields.some((f) => f.name === "esteTest")).map((m) => m.name);
  const rezultate = await Promise.all(
    modele.map(async (model) => {
      const delegat = (db as unknown as Record<string, { count(args: object): Promise<number> }>)[model[0].toLowerCase() + model.slice(1)];
      return [model, await delegat.count({ where: { esteTest: true } })] as const;
    }),
  );
  return rezultate.filter(([, numar]) => numar > 0);
}

incarcaMediu();
const necompletate = campuriNecompletate(site, "site");
let deTest: (readonly [string, number])[] = [];
let fara = "";
try {
  const baza = await asiguraBaza();
  try {
    deTest = await cuClient(dateDeTest);
  } finally {
    await baza.opreste();
  }
} catch (eroare) {
  fara = eroare instanceof Error ? eroare.message : String(eroare);
}

if (necompletate.length) {
  console.error(`config/site.ts, ${necompletate.length} valori necompletate:`);
  for (const camp of necompletate) console.error(`  - ${camp}`);
}
if (deTest.length) {
  console.error("Baza de date are înregistrări de test:");
  for (const [model, numar] of deTest) console.error(`  - ${model}: ${numar}`);
}
if (fara) console.error(`Baza de date nu a putut fi verificată: ${fara}`);

if (necompletate.length || deTest.length || fara) {
  console.error("\nSite-ul nu este gata de lansare. Vezi docs/de-facut-de-proprietar.md.");
  process.exitCode = 1;
} else {
  console.log("Nicio valoare necompletată și nicio dată de test.");
}
