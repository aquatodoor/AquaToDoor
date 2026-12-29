import type { Metadata } from "next";
import { PaginaCos } from "@/componente/cos/PaginaCos";
import { texteCos } from "@/componente/cos/texte";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { getDictionar } from "@/dictionare";
import { metadataRuta } from "@/lib/seo/metadata";

export const generateMetadata = (): Promise<Metadata> => metadataRuta("cos");

export default async function Pagina() {
  const dict = await getDictionar();
  return (
    <div data-lat className="space-y-8">
      <div className="space-y-3">
        <Breadcrumb {...urmaDe(dict, { nume: dict.pagini.cos })} structurat={false} />
        <h1 className="text-4xl">{dict.pagini.cos}</h1>
        <p className="max-w-2xl">{dict.cos.pagina.introducere}</p>
      </div>
      <PaginaCos texte={texteCos(dict)} />
    </div>
  );
}
