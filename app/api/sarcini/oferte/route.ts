/**
 * Începutul și sfârșitul programat al ofertelor și bannerelor (docs/arhitectura.md,
 * secțiunea 5): dacă a trecut vreunul de la ultima chemare, paginile se refac.
 * O cheamă instrumentation.ts.
 */
import { revalidateTag } from "next/cache";
import { schimbariDeProgram } from "@/lib/date/oferte";
import { cheieInterna } from "@/lib/http/cheie-interna";

// de la zero după o pornire: paginile păstrate pe disc pot arăta o ofertă încheiată între timp
let verificatPana = new Date(0);

export async function POST(cerere: Request) {
  if (!cheieInterna(cerere.headers.get("authorization"))) return new Response(null, { status: 401 });
  const acum = new Date();
  const schimbari = await schimbariDeProgram(verificatPana, acum);
  if (schimbari) for (const eticheta of ["oferte", "bannere", "produse"]) revalidateTag(eticheta, { expire: 0 });
  verificatPana = acum;
  return Response.json({ schimbari });
}
