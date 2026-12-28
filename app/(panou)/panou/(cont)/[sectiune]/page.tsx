import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lista } from "@/componente/panou/Lista";
import { AntetPagina, Interzis } from "@/componente/panou/Pagina";
import { Buton } from "@/componente/ui/Buton";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { lista } from "@/lib/date/panou";
import { entitati, esteSectiune } from "@/lib/panou/entitati";
import { are } from "@/lib/roluri";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/panou/[sectiune]">): Promise<Metadata> {
  const { sectiune } = await params;
  return { title: esteSectiune(sectiune) ? t.sectiuni[sectiune] : t.negasit.titlu };
}

export default async function PaginaLista({ params }: PageProps<"/panou/[sectiune]">) {
  const { sectiune } = await params;
  if (!esteSectiune(sectiune)) notFound();
  const utilizator = await cereUtilizator();
  const entitate = entitati[sectiune];
  if (!are(utilizator.rol, entitate.vede)) return <Interzis />;
  const randuri = await lista(sectiune);

  return (
    <>
      <AntetPagina
        titlu={t.sectiuni[sectiune]}
        descriere={t.descrieri[sectiune]}
        actiuni={
          are(utilizator.rol, entitate.creeaza) && (
            <Buton href={`/panou/${sectiune}/nou`} marime="mic" iconita="plus">
              {t.comun.adauga}
            </Buton>
          )
        }
      />
      <Lista key={sectiune} randuri={randuri.map((r) => ({ ...r, cale: `/panou/${sectiune}/${r.id}` }))} />
    </>
  );
}
