import type { Metadata } from "next";
import { AntetPagina, Interzis } from "@/componente/panou/Pagina";
import { Setari } from "@/componente/panou/Setari";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { citesteSetari } from "@/lib/date/setari";
import { are, drept } from "@/lib/roluri";

export const instant = false;
export const metadata: Metadata = { title: t.sectiuni.setari };

export default async function PaginaSetari() {
  const utilizator = await cereUtilizator();
  if (!are(utilizator.rol, drept.administrare)) return <Interzis />;
  return (
    <>
      <AntetPagina titlu={t.sectiuni.setari} descriere={t.descrieri.setari} />
      <Setari {...await citesteSetari()} />
    </>
  );
}
