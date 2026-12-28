import type { Metadata } from "next";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { RezultateCautare } from "@/componente/magazin/RezultateCautare";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { getDictionar } from "@/dictionare";
import { metadataRuta } from "@/lib/seo/metadata";

// Rezultatele vin în pagină, nu într-un <Suspense>: altfel ar rămâne ascunse fără
// JavaScript. Ruta se redă întreagă la fiecare cerere.
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("cautare");
}

export default async function Cautare({ searchParams }: PageProps<"/[limba]/cautare">) {
  const dict = await getDictionar();
  return (
    <div className="space-y-8">
      <Breadcrumb structurat={false} {...urmaDe(dict, { nume: dict.pagini.cautare })} />
      <h1 className="text-3xl sm:text-4xl">{dict.pagini.cautare}</h1>
      <RezultateCautare dict={dict} searchParams={searchParams} />
    </div>
  );
}
