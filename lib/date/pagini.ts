import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";
import { paginaInLimba, type Limba } from "./traducere";

/** Întrebările scrise din panou pentru o pagină fixă. */
export async function getIntrebari(slug: string, limba: Limba = "ro") {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "pagini", `pagina:${slug}`);
  const pagina = await prisma.paginaStatica.findUnique({ where: { slug } });
  return (pagina && paginaInLimba(pagina, limba)?.intrebari) ?? [];
}

/** Titlul și descrierea scrise din panou pentru o pagină fixă, dacă există. */
export async function getSeoPagina(slug: string, limba: Limba = "ro") {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "pagini", `pagina:${slug}`);
  const pagina = await prisma.paginaStatica.findUnique({ where: { slug } });
  const seo = pagina && paginaInLimba(pagina, limba)?.seo;
  return seo ? { titlu: seo.titlu ?? null, descriere: seo.descriere ?? null } : null;
}
