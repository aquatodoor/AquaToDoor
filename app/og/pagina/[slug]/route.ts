/** Imaginile paginilor cu titlu fix, desenate la build. */
import { ruteCuImagine } from "@/config/rute";
import { ro } from "@/dictionare/ro";
import { inexistent } from "@/lib/http/inexistent";
import { raspunsOg } from "@/lib/seo/deseneaza-og";
import { esteRutaCuImagine } from "@/lib/seo/imagine-og";
import { ogPagina } from "@/lib/seo/og-continut";

export function generateStaticParams() {
  return ruteCuImagine.map((slug) => ({ slug }));
}

export async function GET(_cerere: Request, { params }: RouteContext<"/og/pagina/[slug]">) {
  const { slug } = await params;
  if (!esteRutaCuImagine(slug)) return inexistent();
  return raspunsOg(ogPagina(ro.pagini[slug as keyof typeof ro.pagini]));
}
