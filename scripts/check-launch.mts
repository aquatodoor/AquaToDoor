/**
 * Eșuează cât timp site-ul nu poate fi lansat: valori [DE COMPLETAT] în
 * config/site.ts sau în conținutul din bază, înregistrări marcate `esteTest`,
 * date de probă nemarcate (poze din resurse/imagini-demo, coduri TEST), catalog
 * sau zone de livrare lipsă și texte legale neconfirmate. Citește baza din
 * DATABASE_URL și nu schimbă nimic în ea. `npm run build` nu depinde de acest
 * script. Linkurile și `noindex` se verifică pe site pornit, cu check:seo.
 */
import { Prisma, type PrismaClient } from "@prisma/client";
import { readdirSync } from "node:fs";
import { join, parse } from "node:path";
import { DE_COMPLETAT, site } from "../config/site.ts";
import { legalRo } from "../dictionare/legal.ts";
import { ro } from "../dictionare/ro.ts";
import { asiguraBaza, cuClient, incarcaMediu, radacina } from "./baza.mts";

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

/** Conținutul care ajunge pe site; jurnalul și comenzile nu se citesc aici. */
const continut = [
  "categorie", "produs", "oferta", "banner", "zonaLivrare", "autor", "categorieBlog", "articol", "paginaStatica", "setari",
] as const;

/** Pozele de probă nu au „test” în nume: se recunosc după fișierele din proiect. */
const pozeDeProba = readdirSync(join(radacina, "resurse/imagini-demo"), { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".webp"))
  .map((f) => parse(f).base);

/** Ce nu se vede din marcajul `esteTest`, de exemplu după ce a fost scos de mână. */
async function problemeContinut(db: PrismaClient) {
  const probleme: string[] = [];
  for (const model of continut) {
    const delegat = (db as unknown as Record<string, { findMany(): Promise<{ id: string }[]> }>)[model];
    for (const document of await delegat.findMany()) {
      const text = JSON.stringify(document);
      const nume = `${model} ${(document as { slug?: string; nume?: string }).slug ?? (document as { nume?: string }).nume ?? document.id}`;
      if (text.includes(DE_COMPLETAT)) probleme.push(`${nume}: are ${DE_COMPLETAT}`);
      if (pozeDeProba.some((poza) => text.includes(poza))) probleme.push(`${nume}: folosește o poză de probă`);
    }
  }
  for (const p of await db.produs.findMany({ where: { sku: { startsWith: "TEST" } }, select: { slug: true } })) {
    probleme.push(`produs ${p.slug}: cod de produs de probă (TEST...)`);
  }
  if (!(await db.produs.count({ where: { publicat: true } }))) probleme.push("niciun produs publicat");
  if (!(await db.zonaLivrare.count({ where: { activa: true } }))) probleme.push("nicio zonă de livrare activă");
  return probleme;
}

incarcaMediu();
const neconfirmate = [
  ...(legalRo.proiect ? ["dictionare/legal.ts: confidențialitate, termeni și cookies sunt proiecte (legalRo.proiect)"] : []),
  ...(ro.livrare.revocare.proiect ? ["dictionare/ro.ts: textul despre revocare este proiect (livrare.revocare.proiect)"] : []),
];
const faraRevizie = site.limbi.active.includes("ru") && !site.limbi.rusaRevizuita;
const necompletate = campuriNecompletate(site, "site");
let deTest: (readonly [string, number])[] = [];
let inContinut: string[] = [];
let fara = "";
try {
  const baza = await asiguraBaza();
  try {
    deTest = await cuClient(dateDeTest);
    inContinut = await cuClient(problemeContinut);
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
if (inContinut.length) {
  console.error(`Conținut care nu poate fi lansat (${inContinut.length}):`);
  for (const problema of inContinut) console.error(`  - ${problema}`);
}
if (neconfirmate.length) {
  console.error("Texte legale neconfirmate de jurist:");
  for (const text of neconfirmate) console.error(`  - ${text}`);
}
if (faraRevizie) console.error("Traducerea în rusă nu este revăzută de un vorbitor nativ (site.limbi.rusaRevizuita).");
if (fara) console.error(`Baza de date nu a putut fi verificată: ${fara}`);

if (necompletate.length || deTest.length || inContinut.length || neconfirmate.length || faraRevizie || fara) {
  console.error("\nSite-ul nu este gata de lansare. Vezi docs/de-facut-de-proprietar.md.");
  process.exitCode = 1;
} else {
  console.log("Nicio valoare necompletată, nicio dată de test și niciun text legal neconfirmat.");
}
