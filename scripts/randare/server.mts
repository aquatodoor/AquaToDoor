/**
 * Servește pagina de randare: module TypeScript fără build (tipurile se scot
 * din mers), pachetele din node_modules și resursele din cache.
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import type { AddressInfo } from "node:net";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { dosarResurse } from "./resurse.mts";

const radacina = fileURLToPath(new URL("../../", import.meta.url));
export const dosarIesiri = join(dosarResurse, "iesiri");

const tipuri: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".ts": "text/javascript",
  ".mts": "text/javascript",
  ".json": "application/json",
  ".gltf": "model/gltf+json",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ttf": "font/ttf",
};

/** `/x` → fișierul din proiect; extensia TypeScript se poate omite, ca în import. */
function cauta(cale: string): string | null {
  const baza = cale.startsWith("/cache/")
    ? join(dosarResurse, cale.slice("/cache/".length))
    : join(radacina, cale);
  const curat = normalize(baza);
  if (!curat.startsWith(normalize(radacina)) || curat.includes(`${sep}.env`)) return null;
  const variante = [curat, `${curat}.ts`, `${curat}.js`, join(curat, "index.ts"), join(curat, "index.js")];
  return variante.find((f) => existsSync(f) && statSync(f).isFile()) ?? null;
}

export async function porneste() {
  const server = createServer(async (cerere, raspuns) => {
    try {
      const url = new URL(cerere.url ?? "/", "http://localhost");

      if (cerere.method === "POST" && url.pathname === "/salveaza") {
        const nume = url.searchParams.get("nume") ?? "";
        if (!/^[a-z0-9-]+$/.test(nume)) throw new Error("nume nepermis");
        const bucati: Buffer[] = [];
        for await (const bucata of cerere) bucati.push(bucata as Buffer);
        const tinta = join(dosarIesiri, `${nume}.png`);
        await mkdir(dirname(tinta), { recursive: true });
        await writeFile(tinta, Buffer.concat(bucati));
        raspuns.end("ok");
        return;
      }

      const cale = url.pathname === "/" ? "/scripts/randare/pagina.html" : decodeURIComponent(url.pathname);
      const fisier = cauta(cale);
      if (!fisier) {
        raspuns.writeHead(404).end(`lipsește ${cale}`);
        return;
      }
      const extensie = extname(fisier);
      raspuns.setHeader("content-type", tipuri[extensie] ?? "application/octet-stream");
      if (extensie === ".ts" || extensie === ".mts") {
        const sursa = await readFile(fisier, "utf8");
        raspuns.end(stripTypeScriptTypes(sursa, { mode: "strip" }));
        return;
      }
      createReadStream(fisier).pipe(raspuns);
    } catch (eroare) {
      raspuns.writeHead(500).end(String(eroare));
    }
  });

  await new Promise<void>((gata) => server.listen(0, "127.0.0.1", gata));
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
}
