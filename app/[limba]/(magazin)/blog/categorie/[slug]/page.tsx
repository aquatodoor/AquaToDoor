import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PaginaSchelet, urmaDe } from "@/componente/magazin/PaginaSchelet";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { getCategorieBlog, listaArticole, listaCategoriiBlog } from "@/lib/date/articole";
import { parametriSlug } from "@/lib/date/parametri";
import { getRedirect } from "@/lib/date/redirecturi";
import { paginaColectie } from "@/lib/seo/date-structurate";
import { metadataCategorieBlog, metadataNegasit } from "@/lib/seo/pagini";

export const ensureStatic = "navigation";
// Pagina așteaptă rezultatul întreg, ca 404 să fie cod real: nu validăm navigarea instant.
export const instant = false;

export async function generateStaticParams() {
  const categorii = await listaCategoriiBlog();
  return parametriSlug(categorii.map((c) => c.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/[limba]/blog/categorie/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const categorie = await getCategorieBlog(slug);
  if (!categorie) return metadataNegasit();
  return metadataCategorieBlog(categorie, (await listaArticole(slug)).length > 0);
}

export default async function CategorieBlog({
  params,
}: PageProps<"/[limba]/blog/categorie/[slug]">) {
  const { slug } = await params;
  const categorie = await getCategorieBlog(slug);
  if (!categorie) {
    const destinatie = await getRedirect(`/blog/categorie/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }

  const [dict, articole] = await Promise.all([getDictionar(), listaArticole(slug)]);
  return (
    <PaginaSchelet
      urma={{
        ...urmaDe(dict, { nume: dict.navigare.blog, href: rute.blog.cale }, { nume: categorie.nume }),
        structurat: !categorie.esteTest,
      }}
      titlu={categorie.nume}
      text={dict.comun.paginaInConstructie}
      grupuri={[
        {
          titlu: dict.sectiuni.articole,
          legaturi: articole.map((a) => ({
            href: `${rute.blog.cale}/${a.slug}`,
            text: a.titlu,
            nota: a.esteTest ? dict.comun.articolDeTest : undefined,
          })),
        },
      ]}
    >
      {/* o categorie fără articole nu se indexează */}
      <DateStructurate
        noduri={[
          categorie.esteTest || !articole.length
            ? null
            : paginaColectie({
                cale: `${rute.blog.cale}/categorie/${categorie.slug}`,
                titlu: categorie.nume,
                elemente: articole.map((a) => ({ nume: a.titlu, cale: `${rute.blog.cale}/${a.slug}`, esteTest: a.esteTest })),
              }),
        ]}
      />
    </PaginaSchelet>
  );
}
