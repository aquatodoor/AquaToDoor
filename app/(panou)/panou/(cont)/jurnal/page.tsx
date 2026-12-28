import type { Metadata } from "next";
import { AntetPagina, Interzis } from "@/componente/panou/Pagina";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { jurnal } from "@/lib/date/privire";
import { are, drept } from "@/lib/roluri";
import { formatDataOra } from "@/lib/timp";

export const instant = false;
export const metadata: Metadata = { title: t.sectiuni.jurnal };

export default async function PaginaJurnal() {
  const utilizator = await cereUtilizator();
  if (!are(utilizator.rol, drept.administrare)) return <Interzis />;
  const intrari = await jurnal();
  const actiuni = t.jurnal.actiuni;

  return (
    <>
      <AntetPagina titlu={t.sectiuni.jurnal} descriere={t.descrieri.jurnal} />
      {intrari.length ? (
        <ul className="divide-y rounded-card border bg-suprafata">
          {intrari.map((i) => (
            <li key={i.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-4">
              <p className="min-w-0 wrap-break-word">
                <span className="font-bold">{i.cine}</span>
                {` · ${actiuni[i.actiune as keyof typeof actiuni] ?? i.actiune} · ${t.sectiuni[i.model as keyof typeof t.sectiuni] ?? i.model}: ${i.titlu}`}
              </p>
              <p className="text-sm text-ink-slab tabular-nums">{formatDataOra(i.la)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border bg-suprafata p-6 text-ink-slab">{t.comun.niciunul}</p>
      )}
    </>
  );
}
