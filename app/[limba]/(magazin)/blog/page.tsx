import type { Metadata } from "next";
import { PaginaSchelet, urmaDe } from "@/componente/magazin/PaginaSchelet";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { listaArticole, listaCategoriiBlog } from "@/lib/date/articole";
import { paginaColectie } from "@/lib/seo/date-structurate";
import { metadataRuta } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("blog");
}

export default async function Blog() {
  const [dict, categorii, articole] = await Promise.all([
    getDictionar(),
    listaCategoriiBlog(),
    listaArticole(),
  ]);
  return (
    <PaginaSchelet
      urma={urmaDe(dict, { nume: dict.pagini.blog })}
      titlu={dict.pagini.blog}
      text={dict.comun.paginaInConstructie}
      grupuri={[
        {
          titlu: dict.sectiuni.categoriiBlog,
          legaturi: categorii.map((c) => ({
            href: `${rute.blog.cale}/categorie/${c.slug}`,
            text: c.nume,
          })),
        },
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
      <DateStructurate
        noduri={[
          paginaColectie({
            cale: rute.blog.cale,
            titlu: dict.pagini.blog,
            elemente: articole.map((a) => ({ nume: a.titlu, cale: `${rute.blog.cale}/${a.slug}`, esteTest: a.esteTest })),
          }),
        ]}
      />
    </PaginaSchelet>
  );
}
