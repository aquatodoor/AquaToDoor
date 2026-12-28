import "server-only";
/** Bannerul administrat din panou. O poziție arată cel mult unul. */
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";
import { filtruOferteActive } from "./tranzactii";

export async function bannerActiv(pozitie: "acasa-principal" | "produse-sus") {
  "use cache";
  // perioada bannerului se verifică la fel de des ca a ofertelor
  cacheLife("oferte");
  cacheTag("tot", "bannere", "oferte");
  const acum = new Date();
  const bannere = await prisma.banner.findMany({
    where: { pozitie, publicat: true, incepeLa: { lte: acum } },
    orderBy: [{ ordine: "asc" }, { incepeLa: "desc" }],
  });
  const active = new Set(
    (await prisma.oferta.findMany({ where: filtruOferteActive(acum), select: { id: true } })).map((o) => o.id),
  );
  // un banner legat de o ofertă încheiată ar promite un preț care nu mai există
  const banner = bannere.find((b) => (!b.seTerminaLa || b.seTerminaLa > acum) && (!b.ofertaId || active.has(b.ofertaId)));
  if (!banner) return null;
  const { titlu, text, buton, catre, imagineDesktop, imagineMobil, esteTest } = banner;
  return { titlu, text, buton, catre, imagineDesktop, imagineMobil, esteTest };
}
