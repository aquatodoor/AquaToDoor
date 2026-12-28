/**
 * Golește cache-ul întreg (docs/arhitectura.md, secțiunea 5): după repornire,
 * publicare sau o modificare făcută direct în baza de date.
 */
import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";

function cheieCorecta(antet: string | null) {
  const primita = Buffer.from(antet ?? "");
  const asteptata = Buffer.from(`Bearer ${process.env.SECRET_INTERN}`);
  return primita.length === asteptata.length && timingSafeEqual(primita, asteptata);
}

export async function POST(cerere: Request) {
  if (!cheieCorecta(cerere.headers.get("authorization"))) return new Response(null, { status: 401 });
  revalidateTag("tot", { expire: 0 });
  return new Response(null, { status: 204 });
}
