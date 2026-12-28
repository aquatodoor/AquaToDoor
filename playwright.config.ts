import { defineConfig } from "@playwright/test";
import { envTest, PORT_BAZA_GATA } from "./teste/mediu-test";

const PORT = 3210;
const PORT_DEV = 3211;
const baseURL = `http://localhost:${PORT}`;
const baseURLDev = `http://localhost:${PORT_DEV}`;

// variabilele din proces au prioritate față de .env.local
const env = envTest;

export default defineConfig({
  testDir: "./teste",
  fullyParallel: true,
  reporter: "list",
  projects: [
    { name: "productie", testIgnore: ["dev.spec.ts", "seo.spec.ts"], use: { baseURL } },
    // după celelalte: parcurge tot site-ul, deci datele nu trebuie să se schimbe între timp
    { name: "seo", testMatch: "seo.spec.ts", dependencies: ["productie"], use: { baseURL }, fullyParallel: false },
    // puține în paralel, ca serverul de dezvoltare să răspundă în timp
    { name: "dev", testMatch: "dev.spec.ts", use: { baseURL: baseURLDev }, workers: 3, timeout: 90_000 },
  ],
  // pornite pe rând: baza de test (goală la fiecare rulare), build-ul, apoi
  // `next dev`, care scrie separat, în .next/dev
  webServer: [
    {
      command: "node scripts/db-teste.mts",
      url: `http://localhost:${PORT_BAZA_GATA}`,
      reuseExistingServer: false,
      timeout: 300_000,
      env: { ...env, PORT_GATA: String(PORT_BAZA_GATA) },
    },
    {
      command: `npm run build && npx next start -p ${PORT}`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: 300_000,
      env,
    },
    {
      command: `npx next dev -p ${PORT_DEV}`,
      url: baseURLDev,
      reuseExistingServer: false,
      timeout: 120_000,
      env,
    },
  ],
});
