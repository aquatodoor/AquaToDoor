/**
 * Baza de date a testelor: goală la fiecare rulare, pe alt port și în alt dosar.
 * Playwright o pornește prima și așteaptă răspunsul de pe PORT_GATA.
 */
import { rm } from "node:fs/promises";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { cereBazaLocala, cuClient, portDeschis, pornesteMongo, portLocal, pregatesteSchema, radacina } from "./baza.mts";
import { populeazaStructura, populeazaTest } from "./populare.mts";

cereBazaLocala();
const port = portLocal()!;
if (await portDeschis(port)) throw new Error(`Portul ${port} este ocupat.`);

const dosar = join(radacina, ".date-locale/mongo-test");
const fisiere = [process.env.DOSAR_IMAGINI || ".date-locale/imagini-test", process.env.DOSAR_MESAJE || ".date-locale/mesaje-test"];
for (const vechi of [dosar, ...fisiere.map((f) => resolve(radacina, f))]) {
  await rm(vechi, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

await pornesteMongo(port, dosar);
await pregatesteSchema();
await cuClient(async (db) => {
  await populeazaStructura(db);
  await populeazaTest(db);
});

createServer((_cerere, raspuns) => raspuns.end("gata")).listen(Number(process.env.PORT_GATA ?? 3212));
