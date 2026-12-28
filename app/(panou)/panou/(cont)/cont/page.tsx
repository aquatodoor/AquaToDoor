import type { Metadata } from "next";
import { ContPropriu } from "@/componente/panou/ContPropriu";
import { AntetPagina } from "@/componente/panou/Pagina";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";

export const instant = false;
export const metadata: Metadata = { title: t.sectiuni.cont };

export default async function PaginaContPropriu() {
  const utilizator = await cereUtilizator({ permiteFara2fa: true });
  return (
    <>
      <AntetPagina titlu={t.sectiuni.cont} descriere={t.descrieri.cont} />
      <ContPropriu are2fa={utilizator.are2fa} esteTest={utilizator.esteTest} />
    </>
  );
}
