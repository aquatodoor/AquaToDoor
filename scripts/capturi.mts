/**
 * Capturi la 360, 768 și 1440 px, cu erorile din consolă și revărsarea orizontală.
 *
 *   npm run capturi -- http://localhost:3000 .date-locale/capturi / /produse
 */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [baza, dosar, ...argumente] = process.argv.slice(2);

// Git Bash transformă "/produse" în "C:/Program Files/Git/produse" înainte să
// pornească Node; aici se reface calea cerută.
const radacinaGit = process.env.MSYSTEM
  ? process.env.EXEPATH?.replaceAll("\\", "/").replace(/(\/usr)?(\/bin)?\/?$/, "")
  : undefined;
const cai = argumente.map((cale) =>
  radacinaGit && cale.startsWith(`${radacinaGit}/`) ? cale.slice(radacinaGit.length) : cale,
);

if (!baza || !dosar || cai.length === 0) {
  console.error("Folosire: npm run capturi -- <url de bază> <dosar> <cale> [cale ...]");
  process.exit(2);
}

await mkdir(dosar, { recursive: true });
const browser = await chromium.launch();
let probleme = 0;

for (const latime of [360, 768, 1440]) {
  const page = await browser.newPage({ viewport: { width: latime, height: 900 } });
  let erori: string[] = [];
  page.on("console", (mesaj) => mesaj.type() === "error" && erori.push(mesaj.text()));
  page.on("pageerror", (eroare) => erori.push(eroare.message));

  for (const cale of cai) {
    erori = [];
    const raspuns = await page.goto(new URL(cale, baza).href, { waitUntil: "networkidle" });
    const revarsare = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    const nume = cale.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "acasa";
    await page.screenshot({ path: join(dosar, `${nume}-${latime}.png`), fullPage: true });

    // un 404 cerut intenționat apare în consolă ca resursă neîncărcată
    const neasteptate = raspuns?.status() === 404
      ? erori.filter((e) => !e.includes("status of 404"))
      : erori;
    if (revarsare > 0 || neasteptate.length) probleme++;
    console.log(
      `${latime}px ${cale} -> ${raspuns?.status()}, revărsare ${revarsare}px, erori ${neasteptate.length}`,
    );
    for (const eroare of neasteptate) console.log(`    ${eroare}`);
  }
  await page.close();
}

await browser.close();
process.exitCode = probleme ? 1 : 0;
