import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { caleInterna, cheieCale } from "@/lib/cai";
import { prisma } from "./client";

/**
 * Toată tabela, într-o singură intrare de cache. Adresa cerută o alege
 * vizitatorul: ca argument al unei funcții `use cache`, fiecare adresă inventată
 * ar rămâne în memorie (circa 25 KB; limita cache-ului nu o vede). Citirea din
 * bază rămâne aici: făcută în afara unei funcții `use cache`, în timpul randării
 * unei pagini cu `ensureStatic`, dă 500.
 */
async function tabelaRedirecturi() {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "redirecturi");
  const redirecturi = await prisma.redirect.findMany({ select: { deLa: true, catre: true } });
  return new Map(redirecturi.map((r) => [r.deLa, r.catre]));
}

/** Destinația unei adrese vechi (docs/arhitectura.md, 3.4) sau `null`. */
export async function getRedirect(cale: string): Promise<string | null> {
  const catre = (await tabelaRedirecturi()).get(cheieCale(cale));
  // și ce e deja salvat se verifică: o destinație spre alt domeniu nu se servește
  return catre ? caleInterna(catre) : null;
}
