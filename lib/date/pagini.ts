import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";

/** Întrebările scrise din panou pentru o pagină fixă. */
export async function getIntrebari(slug: string) {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "pagini", `pagina:${slug}`);
  const pagina = await prisma.paginaStatica.findUnique({ where: { slug }, select: { intrebari: true } });
  return pagina?.intrebari ?? [];
}

/** Titlul și descrierea scrise din panou pentru o pagină fixă, dacă există. */
export async function getSeoPagina(slug: string) {
  "use cache";
  cacheLife("continut");
  cacheTag("tot", "pagini", `pagina:${slug}`);
  const pagina = await prisma.paginaStatica.findUnique({ where: { slug } });
  return pagina ? { titlu: pagina.seo?.titlu ?? null, descriere: pagina.seo?.descriere ?? null, ru: Boolean(pagina.ru?.publicat) } : null;
}
