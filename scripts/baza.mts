/**
 * Ce au în comun scripturile bazei de date: mediul, MongoDB local (un nod în mod
 * replica set, fără Docker) și aplicarea schemei.
 */
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { connect } from "node:net";
import { join, resolve } from "node:path";
import nextEnv from "@next/env";
import { PrismaClient } from "@prisma/client";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { creeazaIndexuri } from "./indexuri.mts";

export const radacina = resolve(import.meta.dirname, "..");

export function incarcaMediu() {
  nextEnv.loadEnvConfig(radacina, true, { info() {}, error: console.error });
}

/** Portul bazei, numai când adresa arată spre calculatorul acesta. */
export function portLocal(url = process.env.DATABASE_URL ?? "") {
  const potrivire = /^mongodb:\/\/(?:127\.0\.0\.1|localhost):(\d+)\//.exec(url);
  return potrivire ? Number(potrivire[1]) : null;
}

export const portDeschis = (port: number) =>
  new Promise<boolean>((gata) => {
    const conexiune = connect({ port, host: "127.0.0.1" });
    conexiune.once("connect", () => {
      conexiune.destroy();
      gata(true);
    });
    conexiune.once("error", () => gata(false));
  });

/**
 * Pe date existente, biblioteca reconfigurează replica set-ul imediat după
 * pornire, iar din când în când nodul e încă la încărcarea configurației. Se
 * reia numai acel pas, cu același mongod pornit: o repornire ar putea ajunge pe
 * alt port, pentru că biblioteca ține minte 10 secunde porturile cerute.
 */
function reiaInitializarea(replica: MongoMemoryReplSet) {
  // `_initReplSet` nu e publică; versiunea bibliotecii e fixată în package.json
  const intern = replica as unknown as { _initReplSet: () => Promise<void> };
  const initializeaza = intern._initReplSet.bind(replica);
  intern._initReplSet = async () => {
    for (let incercare = 1; ; incercare++) {
      try {
        return await initializeaza();
      } catch (eroare) {
        if ((eroare as { codeName?: string }).codeName !== "ConfigurationInProgress" || incercare >= 30) throw eroare;
        await new Promise((gata) => setTimeout(gata, 500));
      }
    }
  };
}

/**
 * Pornește MongoDB pe portul cerut; datele rămân în dosar și după oprire.
 * Replica set-ul își ține minte portul, deci pe altul nu ar merge.
 */
export async function pornesteMongo(port: number, dosar = join(radacina, ".date-locale/mongo")) {
  await mkdir(dosar, { recursive: true });
  const replica = new MongoMemoryReplSet({
    replSet: { name: "rs0", count: 1, storageEngine: "wiredTiger" },
    instanceOpts: [{ port, dbPath: dosar }],
  });
  // fără doCleanup: false, datele pot fi șterse la oprire
  const opreste = async () => void (await replica.stop({ doCleanup: false }));
  reiaInitializarea(replica);
  await replica.start();
  const folosit = replica.servers[0]?.instanceInfo?.port;
  if (folosit !== port) {
    await opreste();
    throw new Error(`MongoDB a pornit pe portul ${folosit}, nu pe ${port}: portul este ocupat.`);
  }
  return opreste;
}

/**
 * Asincron: ieșirea lui mongod trebuie citită cât lucrează Prisma, altfel
 * tubul se umple și cele două se așteaptă la nesfârșit.
 */
export function aplicaSchema() {
  return new Promise<void>((gata, esec) => {
    const copil = spawn(
      process.execPath,
      [join(radacina, "node_modules/prisma/build/index.js"), "db", "push", "--skip-generate"],
      { cwd: radacina, env: { ...process.env, PRISMA_HIDE_UPDATE_MESSAGE: "1" }, stdio: ["ignore", "pipe", "pipe"] },
    );
    let iesire = "";
    copil.stdout.on("data", (bucata) => (iesire += bucata));
    copil.stderr.on("data", (bucata) => (iesire += bucata));
    copil.on("error", esec);
    copil.on("exit", (cod) => (cod === 0 ? gata() : esec(new Error(`prisma db push a eșuat:\n${iesire}`))));
  });
}

export async function cuClient<T>(lucru: (db: PrismaClient) => Promise<T>) {
  const db = new PrismaClient();
  try {
    return await lucru(db);
  } finally {
    await db.$disconnect();
  }
}

export async function pregatesteSchema() {
  await aplicaSchema();
  await cuClient(creeazaIndexuri);
}

/** Pornește baza locală dacă e oprită. Întoarce oprirea ei (fără efect altfel). */
export async function asiguraBaza() {
  const port = portLocal();
  if (port === null || (await portDeschis(port))) return { pornita: false, opreste: async () => {} };
  return { pornita: true, opreste: await pornesteMongo(port) };
}

/** Datele de test nu ajung niciodată într-o bază care nu e de pe acest calculator. */
export function cereBazaLocala() {
  if (portLocal() === null || process.env.MEDIU === "productie") {
    throw new Error("Datele de test se scriu numai într-o bază locală, cu MEDIU diferit de productie.");
  }
}
