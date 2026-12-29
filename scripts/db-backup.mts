/**
 * Copia de rezervă a bazei de date, ca fișiere JSON (Extended JSON, deci
 * identificatorii și datele își păstrează tipul), și refacerea ei.
 *
 *   npm run db:backup                         scrie în DOSAR_BACKUP (implicit .date-locale/backup)/<data>
 *   npm run db:backup -- --restaureaza <dosar>    reface într-o bază goală
 *
 * Folosește DATABASE_URL. Copia conține date personale: se păstrează într-un loc
 * închis și se șterge după termen. Imaginile nu sunt în bază: ele stau în R2
 * sau, local, în dosarul lor.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import type { Prisma } from "@prisma/client";
import { cuClient, incarcaMediu, pregatesteSchema, radacina } from "./baza.mts";

const PAS = 500;
type Document = Prisma.InputJsonObject;

incarcaMediu();
const [optiune, dosarCerut] = process.argv.slice(2);

async function colectii(db: Parameters<Parameters<typeof cuClient>[0]>[0]) {
  const raspuns = (await db.$runCommandRaw({ listCollections: 1, nameOnly: true, cursor: { batchSize: 1000 } })) as unknown as {
    cursor: { firstBatch: { name: string; type: string }[] };
  };
  return raspuns.cursor.firstBatch.filter((c) => c.type === "collection" && !c.name.startsWith("system.")).map((c) => c.name);
}

async function salveaza() {
  const radacinaCopiilor = resolve(radacina, process.env.DOSAR_BACKUP || ".date-locale/backup");
  const dosar = join(radacinaCopiilor, new Date().toISOString().replace(/[:.]/g, "-"));
  await mkdir(dosar, { recursive: true });
  await cuClient(async (db) => {
    for (const colectie of await colectii(db)) {
      const documente: Document[] = [];
      for (let lot = PAS; lot === PAS; ) {
        const raspuns = (await db.$runCommandRaw({
          find: colectie,
          sort: { _id: 1 },
          skip: documente.length,
          limit: PAS,
          batchSize: PAS,
          singleBatch: true,
        })) as unknown as { cursor: { firstBatch: Document[] } };
        documente.push(...raspuns.cursor.firstBatch);
        lot = raspuns.cursor.firstBatch.length;
      }
      await writeFile(join(dosar, `${colectie}.json`), JSON.stringify(documente), { mode: 0o600 });
      console.log(`${colectie}: ${documente.length}`);
    }
  });
  console.log(`Copia: ${dosar}`);
}

async function restaureaza(dosar: string) {
  const fisiere = (await readdir(dosar)).filter((f) => f.endsWith(".json"));
  if (!fisiere.length) throw new Error(`Nimic de refăcut în ${dosar}.`);
  await cuClient(async (db) => {
    // numai într-o bază goală: nu se amestecă peste date existente
    for (const colectie of await colectii(db)) {
      const { n } = (await db.$runCommandRaw({ count: colectie })) as unknown as { n: number };
      if (n) throw new Error(`Baza nu e goală (${colectie}: ${n}). Refacerea se face într-o bază nouă.`);
    }
  });
  await pregatesteSchema();
  await cuClient(async (db) => {
    for (const fisier of fisiere) {
      const colectie = basename(fisier, ".json");
      const documente = JSON.parse(await readFile(join(dosar, fisier), "utf8")) as Document[];
      for (let i = 0; i < documente.length; i += PAS) {
        const raspuns = await db.$runCommandRaw({ insert: colectie, documents: documente.slice(i, i + PAS) });
        if (raspuns.writeErrors) throw new Error(`${colectie}: ${JSON.stringify(raspuns.writeErrors).slice(0, 300)}`);
      }
      console.log(`${colectie}: ${documente.length}`);
    }
  });
}

if (optiune === "--restaureaza" && dosarCerut) await restaureaza(resolve(dosarCerut));
else if (!optiune) await salveaza();
else throw new Error("Folosire: db-backup.mts [--restaureaza <dosar>]");
