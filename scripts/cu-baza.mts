/**
 * Rulează `next dev`, `next build` sau `next start` cu baza locală pornită. Cu o
 * bază din altă parte (Atlas) pornește direct Next.js.
 */
import { spawn } from "node:child_process";
import { join } from "node:path";
import { asiguraBaza, cuClient, incarcaMediu, portLocal, pregatesteSchema, radacina } from "./baza.mts";
import { populeazaStructura, populeazaTest } from "./populare.mts";

const [comanda = "dev", ...argumente] = process.argv.slice(2);
// Next.js își încarcă singur fișierele .env; primește mediul de dinainte
const mediu = { ...process.env };
incarcaMediu();

// în producție baza este treaba serverului, nu a acestui script
const baza = process.env.MEDIU === "productie" ? { pornita: false, opreste: async () => {} } : await asiguraBaza();
if (baza.pornita) {
  await pregatesteSchema();
  await cuClient(async (db) => {
    await populeazaStructura(db);
    // datele de test apar numai la lucru, nu într-un build
    if (comanda === "dev" && portLocal() !== null && process.env.MEDIU === "local") await populeazaTest(db);
  });
}

const copil = spawn(process.execPath, [join(radacina, "node_modules/next/dist/bin/next"), comanda, ...argumente], {
  cwd: radacina,
  env: mediu,
  stdio: "inherit",
});
// Ctrl+C ajunge și la copil; aici se așteaptă să se închidă, apoi se oprește baza
process.on("SIGINT", () => {});
process.on("SIGTERM", () => copil.kill("SIGTERM"));
copil.on("exit", async (cod) => {
  await baza.opreste();
  process.exit(cod ?? 0);
});
