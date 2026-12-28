import type { Metadata } from "next";
import { PaginaSchelet, urmaDe } from "@/componente/magazin/PaginaSchelet";
import { rute, type IdRuta } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import type { Dictionar } from "@/dictionare/ro";
import { metadataRuta } from "@/lib/seo/metadata";

type IdSimplu = IdRuta & keyof Dictionar["pagini"] & keyof Dictionar["seo"]["pagini"];

/** Pagina-schelet a unei rute fără date proprii: metadata și conținut. */
export function paginaSimpla(id: IdSimplu) {
  async function generateMetadata(): Promise<Metadata> {
    return metadataRuta(id);
  }

  async function Pagina() {
    const dict = await getDictionar();
    // paginile neindexate au firimituri, dar nu și date structurate
    const urma = { ...urmaDe(dict, { nume: dict.pagini[id] }), structurat: rute[id].indexare };
    return <PaginaSchelet urma={urma} titlu={dict.pagini[id]} text={dict.comun.paginaInConstructie} />;
  }

  return { generateMetadata, Pagina };
}
