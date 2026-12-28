import type { Metadata } from "next";
import { PaginaSchelet, urmaDe } from "@/componente/magazin/PaginaSchelet";
import { ListaOferte } from "@/componente/magazin/Vitrina";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { listaOferte } from "@/lib/date/oferte";
import { paginaColectie } from "@/lib/seo/date-structurate";
import { metadataRuta } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("oferte");
}

export default async function Oferte() {
  const [dict, oferte] = await Promise.all([getDictionar(), listaOferte()]);
  return (
    <PaginaSchelet
      urma={urmaDe(dict, { nume: dict.pagini.oferte })}
      titlu={dict.pagini.oferte}
      text={oferte.some((o) => o.esteTest) ? dict.comun.ofertaDeTest : dict.comun.paginaInConstructie}
      deTest={oferte.some((o) => o.esteTest)}
    >
      <DateStructurate
        noduri={[
          paginaColectie({
            cale: rute.oferte.cale,
            titlu: dict.pagini.oferte,
            // aceleași oferte ca în listă: cele fără preț nu se arată
            elemente: oferte
              .filter((o) => o.pret !== null)
              .map((o) => ({ nume: o.nume, cale: `${rute.oferte.cale}/${o.slug}`, esteTest: o.esteTest })),
          }),
        ]}
      />
      <ListaOferte oferte={oferte} dict={dict} />
    </PaginaSchelet>
  );
}
