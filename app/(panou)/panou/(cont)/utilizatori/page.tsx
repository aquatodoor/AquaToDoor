import type { Metadata } from "next";
import { AntetPagina, Interzis } from "@/componente/panou/Pagina";
import { Utilizatori } from "@/componente/panou/Utilizatori";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { listaUtilizatori } from "@/lib/date/utilizatori";
import { are, drept } from "@/lib/roluri";

export const instant = false;
export const metadata: Metadata = { title: t.sectiuni.utilizatori };

export default async function PaginaUtilizatori() {
  const utilizator = await cereUtilizator();
  if (!are(utilizator.rol, drept.administrare)) return <Interzis />;
  return (
    <>
      <AntetPagina titlu={t.sectiuni.utilizatori} descriere={t.descrieri.utilizatori} />
      <Utilizatori conturi={await listaUtilizatori()} idPropriu={utilizator.id} />
    </>
  );
}
