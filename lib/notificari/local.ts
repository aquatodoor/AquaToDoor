import "server-only";
/** Înlocuitorul local al emailului și al Telegramului: fișiere. */
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

export async function scrieLocal(fel: "email" | "telegram", fisiere: Record<string, string>) {
  const dosar = join(resolve(/* turbopackIgnore: true */ process.env.DOSAR_MESAJE || ".date-locale"), fel);
  await mkdir(dosar, { recursive: true });
  const nume = `${new Date().toISOString().replace(/[:.]/g, "-")}-${randomBytes(3).toString("hex")}`;
  await Promise.all(Object.entries(fisiere).map(([extensie, continut]) => writeFile(join(dosar, `${nume}.${extensie}`), continut)));
}
