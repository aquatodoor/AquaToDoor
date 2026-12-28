import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Formular } from "@/componente/panou/Formular";
import { AntetPagina, Caseta, Interzis, Negasit } from "@/componente/panou/Pagina";
import { Buton } from "@/componente/ui/Buton";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { citeste, optiuni } from "@/lib/date/panou";
import { campurile, entitati, esteSectiune } from "@/lib/panou/entitati";
import type { Camp, SursaOptiuni } from "@/lib/panou/tipuri";
import { are } from "@/lib/roluri";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/panou/[sectiune]/[id]">): Promise<Metadata> {
  const { sectiune } = await params;
  return { title: esteSectiune(sectiune) ? t.sectiuni[sectiune] : t.negasit.titlu };
}

/** Listele din baza de date de care are nevoie formularul. */
function surse(campuri: Camp[]): SursaOptiuni[] {
  return campuri.flatMap((camp) => {
    if (camp.tip === "lista" || camp.tip === "grup") return surse(camp.campuri);
    if ((camp.tip === "alegere" || camp.tip === "alegeri") && typeof camp.optiuni === "string") return [camp.optiuni];
    return [];
  });
}

export default async function PaginaDocument({ params }: PageProps<"/panou/[sectiune]/[id]">) {
  const { sectiune, id } = await params;
  if (!esteSectiune(sectiune)) notFound();
  const utilizator = await cereUtilizator();
  const entitate = entitati[sectiune];
  const nou = id === "nou";
  if (!are(utilizator.rol, nou ? entitate.creeaza : entitate.vede)) return <Interzis />;

  const lista = `/panou/${sectiune}`;
  const doc = await citeste(sectiune, nou ? null : id);
  if (!doc) return <Negasit inapoi={lista} />;
  const alegeri = await optiuni([...new Set(surse(campurile(sectiune)))]);
  // un produs nu se asociază cu el însuși
  if (sectiune === "produse" && alegeri.produse) alegeri.produse = alegeri.produse.filter((o) => o.valoare !== doc.id);

  return (
    <>
      <AntetPagina
        inapoi={lista}
        titlu={nou ? ((t.titluNou as Record<string, string>)[sectiune] ?? t.comun.adauga) : doc.titlu}
        actiuni={
          doc.cale && (
            <Buton href={doc.cale} marime="mic" varianta="secundar">
              {t.comun.veziPeSite}
            </Buton>
          )
        }
      />
      {doc.informatii.length > 0 && (
        <Caseta titlu={t.sectiuniFormular.detalii} className="mb-5">
          <dl className="grid gap-3 sm:grid-cols-2">
            {doc.informatii.map((i) => (
              <div key={i.eticheta} className="min-w-0">
                <dt className="text-sm text-ink-slab">{i.eticheta}</dt>
                <dd className="whitespace-pre-line wrap-break-word">{i.valoare}</dd>
              </div>
            ))}
          </dl>
        </Caseta>
      )}
      <Formular
        // datele schimbate pe server repornesc formularul de la ele
        key={nou ? `${sectiune}:nou` : `${sectiune}:${id}:${JSON.stringify(doc.valori)}`}
        sectiune={sectiune}
        id={doc.id}
        sectiuni={entitate.sectiuni}
        optiuni={alegeri}
        valori={doc.valori}
        editabile={doc.editabile}
        poateSterge={doc.poateSterge}
      />
    </>
  );
}
