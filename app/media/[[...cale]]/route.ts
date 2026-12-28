/**
 * Fișierele încărcate, în varianta locală de stocare. Numele conține amprenta
 * conținutului, deci un fișier nu se schimbă niciodată sub aceeași adresă.
 */
import { inexistent } from "@/lib/http/inexistent";
import { citesteFisier } from "@/lib/stocare";

export async function GET(_cerere: Request, { params }: RouteContext<"/media/[[...cale]]">) {
  const { cale = [] } = await params;
  const fisier = await citesteFisier(cale.join("/"));
  if (!fisier) return inexistent();
  return new Response(new Uint8Array(fisier.continut), {
    headers: {
      "content-type": fisier.tip,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
