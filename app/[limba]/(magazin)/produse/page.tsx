import type { Metadata } from "next";
import { PaginaListare } from "@/componente/catalog/PaginaListare";
import { AjutorCantitate } from "@/componente/magazin/AjutorCantitate";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { getIntrebari } from "@/lib/date/in-limba";
import { listaProduse } from "@/lib/date/in-limba";
import { paginaColectie } from "@/lib/seo/date-structurate";
import { metadataRuta } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("produse");
}

export default async function Produse() {
  const [dict, produse, intrebari] = await Promise.all([getDictionar(), listaProduse(), getIntrebari("produse")]);
  return (
    <>
      <DateStructurate
        noduri={[
          paginaColectie({
            cale: rute.produse.cale,
            titlu: dict.pagini.produse,
            descriere: dict.catalog.introducere,
            elemente: produse.map((p) => ({ nume: p.nume, cale: `/produs/${p.slug}`, esteTest: p.esteTest })),
          }),
        ]}
      />
      <PaginaListare
        dict={dict}
        urma={urmaDe(dict, { nume: dict.pagini.produse })}
        titlu={dict.pagini.produse}
        introducere={dict.catalog.introducere}
        produse={produse}
        intrebari={intrebari}
      />
      <AjutorCantitate dict={dict} asezare="panou" className="mt-12 lg:mt-24" />
    </>
  );
}
