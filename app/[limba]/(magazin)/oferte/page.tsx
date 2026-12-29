import type { Metadata } from "next";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { ListaOferte } from "@/componente/magazin/Vitrina";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Buton } from "@/componente/ui/Buton";
import { StareGoala } from "@/componente/ui/Stari";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { listaOferte } from "@/lib/date/in-limba";
import { formatLei } from "@/lib/preturi/format";
import { paginaColectie } from "@/lib/seo/date-structurate";
import { metadataRuta } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("oferte");
}

export default async function Oferte() {
  const [dict, toate] = await Promise.all([getDictionar(), listaOferte()]);
  const t = dict.oferte;
  // cele fără preț au un produs scos din magazin: nu se arată
  const oferte = toate.filter((o) => o.pret !== null);
  const economie = Math.max(0, ...oferte.map((o) => (o.pretFaraOferta ?? o.pret!) - o.pret!));
  const cifre = [
    ...(oferte.length ? [{ nume: t.active, valoare: String(oferte.length) }] : []),
    ...(economie > 0 ? [{ nume: t.economiePanaLa, valoare: `${formatLei(economie)} ${dict.componente.moneda}` }] : []),
  ];

  return (
    <div data-lat className="space-y-10 lg:space-y-16">
      <header>
        <Breadcrumb {...urmaDe(dict, { nume: dict.pagini.oferte })} />
        <div className="mt-2 grila items-end gap-y-4 border-b border-ink pb-6">
          <div className="col-span-12 space-y-3 lg:col-span-7">
            <h1 className="text-4xl lg:text-5xl">{dict.pagini.oferte}</h1>
            <p className="max-w-xl text-lg">{t.introducere}</p>
          </div>
          {cifre.length > 0 && (
            <dl className="col-span-12 flex flex-wrap gap-x-10 gap-y-3 lg:col-span-5 lg:justify-end">
              {cifre.map((f) => (
                <div key={f.nume} className="flex flex-col-reverse">
                  <dt className="text-sm text-ink-slab">{f.nume}</dt>
                  <dd className="font-titlu text-3xl whitespace-nowrap tabular-nums">{f.valoare}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {oferte.some((o) => o.esteTest) && (
          <p className="mt-4 border-l-4 border-avertizare bg-fundal-avertizare px-4 py-3">{dict.comun.ofertaDeTest}</p>
        )}
      </header>

      <DateStructurate
        noduri={[
          paginaColectie({
            cale: rute.oferte.cale,
            titlu: dict.pagini.oferte,
            elemente: oferte.map((o) => ({ nume: o.nume, cale: `${rute.oferte.cale}/${o.slug}`, esteTest: o.esteTest })),
          }),
        ]}
      />

      {oferte.length > 0 ? (
        <ListaOferte oferte={oferte} dict={dict} />
      ) : (
        <StareGoala
          titlu={t.goalaTitlu}
          text={t.goalaText}
          className="rounded-card border bg-suprafata"
          actiune={
            <Buton href={rute.produse.cale} varianta="cumpara" iconitaDupa="sageata">
              {t.goalaActiune}
            </Buton>
          }
        />
      )}

      <section aria-labelledby="reguli-titlu" className="grila gap-y-4">
        <TitluSectiune id="reguli-titlu" titlu={t.reguliTitlu} className="col-span-12 self-start lg:col-span-4" />
        <dl className="col-span-12 divide-y border-b lg:col-span-8 lg:border-t lg:border-t-ink">
          {t.reguli.map((r) => (
            <div key={r.nume} className="grid gap-x-6 py-4 sm:grid-cols-[10rem_1fr]">
              <dt className="font-bold">{r.nume}</dt>
              <dd className="text-ink-slab">{r.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
