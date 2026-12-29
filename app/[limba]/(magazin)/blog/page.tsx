import type { Metadata } from "next";
import { cuArticole, FaraArticole, ListaArticole, TemeBlog } from "@/componente/blog/Articole";
import { CapBlog } from "@/componente/blog/CapBlog";
import { fotografii } from "@/componente/grafica/fotografii";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { AjutorCantitate } from "@/componente/magazin/AjutorCantitate";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { listaArticole, listaCategoriiBlog } from "@/lib/date/in-limba";
import { paginaColectie } from "@/lib/seo/date-structurate";
import { metadataRuta } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("blog");
}

export default async function Blog() {
  const [dict, categorii, articole] = await Promise.all([getDictionar(), listaCategoriiBlog(), listaArticole()]);
  return (
    <>
      {/* React mută legătura în <head> */}
      {dict.limba === "ro" && <link rel="alternate" type="application/rss+xml" title={dict.blog.rss.titlu} href="/blog/rss.xml" />}
      <CapBlog urma={urmaDe(dict, { nume: dict.pagini.blog })} titlu={dict.pagini.blog} text={dict.blog.introducere} imagine={fotografii.paharGol} />
      <div className="cadru space-y-6 py-8 lg:py-14">
        <TemeBlog dict={dict} categorii={cuArticole(categorii, articole)} />
        {articole.length ? <ListaArticole articole={articole} dict={dict} /> : <FaraArticole dict={dict} />}
      </div>
      <AjutorCantitate dict={dict} />
      <DateStructurate
        noduri={[
          paginaColectie({
            cale: rute.blog.cale,
            titlu: dict.pagini.blog,
            elemente: articole.map((a) => ({ nume: a.titlu, cale: `${rute.blog.cale}/${a.slug}`, esteTest: a.esteTest })),
          }),
        ]}
      />
    </>
  );
}
