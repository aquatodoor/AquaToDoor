import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { EvenimentCumparare } from "@/componente/analiza/Analiza";
import { fotografii } from "@/componente/grafica/fotografii";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Buton } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";
import { Incarcare, StareGoala } from "@/componente/ui/Stari";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import type { Dictionar } from "@/dictionare/ro";
import { comandaPublica } from "@/lib/date/comanda-publica";
import { limbaCurenta } from "@/lib/limba-curenta";
import { emailConfigurat } from "@/lib/email/configurat";
import { cx } from "@/lib/cx";
import { formatLei } from "@/lib/preturi/format";
import { metadataRuta } from "@/lib/seo/metadata";
import { formatData } from "@/lib/timp";

export const generateMetadata = (): Promise<Metadata> => metadataRuta("confirmare");

export default async function Pagina({ searchParams }: PageProps<"/[limba]/comanda/confirmare">) {
  const dict = await getDictionar();
  return (
    <div data-lat className="space-y-8">
      <div className="space-y-3">
        <Breadcrumb {...urmaDe(dict, { nume: dict.pagini.confirmare })} structurat={false} />
        <h1 className="text-2xl">{dict.pagini.confirmare}</h1>
      </div>
      {/* cheia din adresă se citește la cerere; restul paginii e static */}
      <Suspense fallback={<Incarcare eticheta={dict.comanda.seIncarca} />}>
        <Comanda dict={dict} parametri={searchParams} />
      </Suspense>
    </div>
  );
}

async function Comanda({ dict, parametri }: { dict: Dictionar; parametri: Promise<{ c?: string | string[] }> }) {
  const { c: cheie } = await parametri;
  const comanda = typeof cheie === "string" ? await comandaPublica(cheie, await limbaCurenta()) : null;
  const t = dict.confirmare;

  if (!comanda) {
    return (
      <StareGoala
        className="rounded-panou bg-suprafata"
        titlu={t.negasita.titlu}
        text={t.negasita.text}
        actiune={
          <Buton href={rute.produse.cale} iconitaDupa="sageata">
            {t.negasita.actiune}
          </Buton>
        }
      />
    );
  }

  const lei = (bani: number) => `${formatLei(bani)} ${dict.componente.moneda}`;
  const s = dict.comanda;
  const anulata = comanda.stare === "ANULATA";
  const cand = `${formatData(comanda.livrareData, dict.limba)}, ${comanda.livrareInterval}`;
  // câți pași sunt deja făcuți, după starea comenzii
  const facut = { NOUA: 1, CONFIRMATA: 2, IN_LIVRARE: 2, LIVRATA: 3, RETURNATA: 3, ANULATA: 0 }[comanda.stare];

  return (
    <div className="space-y-10">
      {!anulata && (
        <EvenimentCumparare
          cheie={cheie as string}
          comanda={{ numar: comanda.numar, total: comanda.total, costLivrare: comanda.costLivrare, garantii: comanda.garantii, linii: comanda.linii }}
        />
      )}
      <section className="grid overflow-hidden rounded-panou bg-suprafata md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-5 p-5 sm:p-10">
          <span className="grid size-14 place-items-center rounded-full bg-fundal-succes text-succes">
            <Iconita nume={anulata ? "info" : "bifa"} className="size-7" />
          </span>
          <h2 data-numar className="text-3xl">
            {t.primita.replace("{numar}", String(comanda.numar))}
          </h2>
          <p className="max-w-lg text-lg">{anulata ? t.anulata : t.text.replace("{telefon}", () => comanda.telefon)}</p>
          {!anulata && comanda.cuEmail && emailConfigurat() && <p>{t.email}</p>}
          {!anulata && (
            <ol className="ml-1.5 border-l border-ink pt-1 sm:ml-0 sm:grid sm:grid-cols-3 sm:border-t sm:border-l-0 sm:pt-0">
              {t.pasi.map((pas, i) => (
                <li
                  key={pas}
                  aria-current={i === facut ? "step" : undefined}
                  className={cx(
                    "relative pb-5 pl-6 last:pb-0 before:absolute before:top-1.5 before:-left-[0.40625rem] before:size-3 before:rounded-full before:border-2 before:border-ink sm:pt-5 sm:pr-4 sm:pb-0 sm:pl-0 sm:before:-top-[0.40625rem] sm:before:left-0",
                    i < facut ? "before:bg-ink" : "before:bg-suprafata",
                  )}
                >
                  <span className="block font-titlu text-xl">{pas}</span>
                  {i === 2 && <span className="block text-sm">{cand}</span>}
                </li>
              ))}
            </ol>
          )}
        </div>
        {/* apa din comandă, ca fotografie: aceeași lumină ca în tot magazinul */}
        <div className="relative hidden min-h-72 md:block">
          <Image src={fotografii.bidonPahar} alt={dict.componente.fotografii.bidonPahar} fill sizes="(width >= 48rem) 30rem, 1px" className="object-cover" />
        </div>
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
        <section className="min-w-0 space-y-3">
          <h2 className="border-b border-ink pb-3 text-2xl">{t.detalii}</h2>
          <ul>
            {comanda.linii.map((l) => (
              <li key={l.slug} className="flex justify-between gap-4 border-b py-3">
                <span className="min-w-0">
                  {l.cantitate} × {l.nume}
                </span>
                <span className="whitespace-nowrap tabular-nums">{lei(l.total)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 tabular-nums">
            {comanda.reducere > 0 && (
              <div className="flex justify-between gap-4 text-succes">
                <dt>{s.reducere}</dt>
                <dd>−{lei(comanda.reducere)}</dd>
              </div>
            )}
            {comanda.garantii > 0 && (
              <div className="flex justify-between gap-4">
                <dt>{s.garantie}</dt>
                <dd>{lei(comanda.garantii)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt>{s.livrare}</dt>
              <dd>{comanda.costLivrare ? lei(comanda.costLivrare) : s.livrareGratuita}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-3">
              <dt className="font-bold">{s.total}</dt>
              <dd data-total className="font-titlu text-3xl whitespace-nowrap">
                {lei(comanda.total)}
              </dd>
            </div>
          </dl>
        </section>
        <aside className="min-w-0 space-y-4 rounded-panou bg-nisip p-5 sm:p-8">
          <dl className="space-y-4">
            <div>
              <dt className="text-sm font-bold">{t.livrare}</dt>
              <dd>
                {comanda.localitate}, {cand}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-bold">{t.plata}</dt>
              <dd>{s.plata[comanda.metodaPlata].nume}</dd>
            </div>
          </dl>
          {comanda.esteTest && <p className="text-sm">{s.deTest}</p>}
          <Buton href={rute.acasa.cale} varianta="secundar" iconitaDupa="sageata">
            {t.continua}
          </Buton>
        </aside>
      </div>
    </div>
  );
}
