import type { Metadata } from "next";
import { ComandaNoua } from "@/componente/panou/ComandaNoua";
import { AntetPagina, Interzis } from "@/componente/panou/Pagina";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { optiuniComanda } from "@/lib/date/comenzi";
import { are, drept } from "@/lib/roluri";

export const instant = false;
export const metadata: Metadata = { title: t.comenzi.noua };

export default async function PaginaComandaNoua() {
  const utilizator = await cereUtilizator();
  if (!are(utilizator.rol, drept.vanzare)) return <Interzis />;
  return (
    <>
      <AntetPagina titlu={t.comenzi.noua} inapoi="/panou/comenzi" />
      <ComandaNoua optiuni={await optiuniComanda()} />
    </>
  );
}
