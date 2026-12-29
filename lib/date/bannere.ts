import "server-only";
/** Bannerul administrat din panou. O poziție arată cel mult unul. */
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "./client";
import { listaOferte } from "./oferte";
import { bannerInLimba, type Limba } from "./traducere";

export async function bannerActiv(pozitie: "acasa-principal" | "produse-sus", limba: Limba = "ro") {
  "use cache";
  // perioada bannerului se verifică la fel de des ca a ofertelor
  cacheLife("oferte");
  cacheTag("tot", "bannere", "oferte");
  const acum = new Date();
  const toate = await prisma.banner.findMany({
    where: { pozitie, publicat: true, incepeLa: { lte: acum } },
    orderBy: [{ ordine: "asc" }, { incepeLa: "desc" }],
  });
  const bannere = toate.flatMap((b) => bannerInLimba(b, limba) ?? []);
  // un banner care trimite la o ofertă (legată sau numai prin adresă) apare doar cât oferta se
  // poate cumpăra: altfel ar promite un preț care nu mai există
  const oferte = (await listaOferte(limba)).filter((o) => o.pret !== null);
  const sfarsituri = (b: (typeof bannere)[number]) => {
    const spreOferta = /^\/oferte\/([^/?#]+)/.exec(b.catre)?.[1];
    const legate = [
      ...(b.ofertaId ? [oferte.find((o) => o.id === b.ofertaId)] : []),
      ...(spreOferta ? [oferte.find((o) => o.slug === spreOferta)] : []),
    ];
    if (legate.includes(undefined) || (b.seTerminaLa && b.seTerminaLa <= acum)) return null;
    return [b.seTerminaLa?.getTime(), ...legate.map((o) => o!.expiraLa)].filter((m) => typeof m === "number");
  };
  const banner = bannere.find((b) => sfarsituri(b) !== null);
  if (!banner) return null;
  const momente = sfarsituri(banner)!;
  const expiraLa = momente.length ? Math.min(...momente) : null;
  const { titlu, text, buton, catre, imagineDesktop, imagineMobil, esteTest } = banner;
  return { titlu, text, buton, catre, imagineDesktop, imagineMobil, esteTest, expiraLa };
}
