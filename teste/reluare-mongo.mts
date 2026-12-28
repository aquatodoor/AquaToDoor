/**
 * Rulat de teste/baza.spec.ts în două procese, ca la două porniri adevărate:
 * `creeaza` lasă date într-un dosar; `reia` pornește din nou pe ele cu eroarea
 * „ConfigurationInProgress” injectată de două ori.
 */
import { PrismaClient } from "@prisma/client";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { pornesteMongo } from "../scripts/baza.mts";

const [pas, port, dosar] = process.argv.slice(2);
let injectate = 0;

if (pas === "reia") {
  const prototip = MongoMemoryReplSet.prototype as unknown as { _initReplSet: (this: unknown) => Promise<void> };
  const original = prototip._initReplSet;
  prototip._initReplSet = function () {
    if (injectate >= 2) return original.call(this);
    injectate++;
    return Promise.reject(Object.assign(new Error("eroare injectată"), { codeName: "ConfigurationInProgress" }));
  };
}

const opreste = await pornesteMongo(Number(port), dosar);
const db = new PrismaClient({
  datasourceUrl: `mongodb://127.0.0.1:${port}/proba?replicaSet=rs0&directConnection=true&serverSelectionTimeoutMS=5000`,
});
if (pas === "creeaza") await db.$runCommandRaw({ insert: "proba", documents: [{ text: "rămâne" }] });
// numărarea cere un primar pe portul din configurația salvată
const raspuns = await db.$runCommandRaw({ count: "proba" });
await db.$disconnect();
await opreste();
console.log(`REZULTAT ${JSON.stringify({ injectate, documente: raspuns.n })}`);
