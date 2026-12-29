import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PaginaListare } from "@/componente/catalog/PaginaListare";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { getCategorie, listaCategorii } from "@/lib/date/in-limba";
import { parametriSlug } from "@/lib/date/parametri";
import { listaProduse } from "@/lib/date/in-limba";
import { getRedirect } from "@/lib/date/redirecturi";
import { paginaColectie } from "@/lib/seo/date-structurate";
import { metadataCategorie, metadataNegasit } from "@/lib/seo/pagini";

export const ensureStatic = "navigation";
// Pagina așteaptă rezultatul întreg, ca 404 să fie cod real: nu validăm navigarea instant.
export const instant = false;

export async function generateStaticParams() {
  const categorii = await listaCategorii();
  return parametriSlug(categorii.map((c) => c.slug), "categorie");
}

export async function generateMetadata({
  params,
}: PageProps<"/[limba]/produse/[categorie]">): Promise<Metadata> {
  const { categorie: slug } = await params;
  const categorie = await getCategorie(slug);
  return categorie ? metadataCategorie(categorie, await listaProduse(slug)) : metadataNegasit();
}

export default async function Categorie({ params }: PageProps<"/[limba]/produse/[categorie]">) {
  const { categorie: slug } = await params;
  const categorie = await getCategorie(slug);
  if (!categorie) {
    // numai cereri fără parametri: pe celelalte le-a tratat deja Proxy
    const destinatie = await getRedirect(`/produse/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }

  const [dict, produse] = await Promise.all([getDictionar(), listaProduse(slug)]);
  // ce e scris în panou are prioritate, câmp cu câmp; altfel textele din dicționar
  const implicit = dict.catalog.categoriiImplicite[slug];
  const introducere =
    categorie.introducere || implicit?.introducere || dict.catalog.introducereCategorie.replace("{nume}", () => categorie.nume);
  return (
    <>
      <DateStructurate
        noduri={[
          categorie.esteTest
            ? null
            : paginaColectie({
                cale: `${rute.produse.cale}/${categorie.slug}`,
                titlu: categorie.h1,
                descriere: introducere,
                elemente: produse.map((p) => ({ nume: p.nume, cale: `/produs/${p.slug}`, esteTest: p.esteTest })),
              }),
        ]}
      />
      <PaginaListare
        dict={dict}
        urma={{
          ...urmaDe(dict, { nume: dict.navigare.produse, href: rute.produse.cale }, { nume: categorie.nume }),
          structurat: !categorie.esteTest,
        }}
        titlu={categorie.h1}
        introducere={introducere}
        produse={produse}
        curenta={categorie.slug}
        imagine={categorie.imagine}
        textJos={categorie.textJos || implicit?.text}
        titluText={categorie.textJos ? undefined : implicit?.titluText}
        intrebari={categorie.intrebari.length ? categorie.intrebari : implicit?.intrebari}
        titluIntrebari={categorie.intrebari.length ? undefined : implicit?.titluIntrebari}
      />
    </>
  );
}
