/**
 * Golește cache-ul întreg (docs/arhitectura.md, secțiunea 5): după repornire,
 * publicare sau o modificare făcută direct în baza de date.
 */
import { revalidateTag } from "next/cache";
import { cheieInterna } from "@/lib/http/cheie-interna";

export async function POST(cerere: Request) {
  if (!cheieInterna(cerere.headers.get("authorization"))) return new Response(null, { status: 401 });
  revalidateTag("tot", { expire: 0 });
  return new Response(null, { status: 204 });
}
