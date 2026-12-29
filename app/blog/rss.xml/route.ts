/** Fluxul RSS al articolelor publicate. */
import { site } from "@/config/site";
import { rute } from "@/config/rute";
import { ro } from "@/dictionare/ro";
import { listaArticole } from "@/lib/date/articole";
import { fluxRss } from "@/lib/blog/rss";

export async function GET() {
  const articole = await listaArticole();
  const radacina = `https://${site.domeniu.principal}`;
  const xml = fluxRss({
    titlu: ro.blog.rss.titlu,
    descriere: ro.blog.introducere,
    limba: site.limbi.implicita,
    legatura: `${radacina}${rute.blog.cale}`,
    adresa: `${radacina}/blog/rss.xml`,
    articole: articole
      .filter((a) => !a.esteTest)
      .map((a) => ({ titlu: a.titlu, rezumat: a.rezumat, categorie: a.categorie.nume, publicatLa: a.publicatLa, legatura: `${radacina}${rute.blog.cale}/${a.slug}` })),
  });
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
