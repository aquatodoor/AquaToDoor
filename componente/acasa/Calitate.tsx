/** Numai cu un buletin de analiză încărcat din panou; altfel secțiunea lipsește. */
import { LegaturaSectiune, TitluSectiune } from "@/componente/acasa/Titlu";
import { TabelCompozitie } from "@/componente/magazin/TabelCompozitie";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import type { calitateaApei } from "@/lib/date/produse";
import { urlFisier } from "@/lib/stocare/url";

export function Calitate({ apa, dict }: { apa: NonNullable<Awaited<ReturnType<typeof calitateaApei>>>; dict: Dictionar }) {
  const t = dict.acasa.calitate;
  const fapte = [
    [t.sursa, apa.sursaApei],
    [t.producator, apa.producator],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <section aria-labelledby="calitate-titlu" className="cadru grila gap-y-8 pt-12 lg:pt-24">
      <div className="col-span-12 lg:col-span-4">
        <TitluSectiune id="calitate-titlu" titlu={t.titlu} text={t.text.replace("{nume}", () => apa.nume)} />
        {apa.esteTest && <p className="mt-2 text-xs text-avertizare">{dict.comun.produsDeTest}</p>}
        {fapte.length > 0 && (
          <dl className="mt-6 divide-y border-y">
            {fapte.map(([nume, valoare]) => (
              <div key={nume} className="py-3">
                <dt className="text-sm text-ink-slab">{nume}</dt>
                <dd className="font-titlu text-xl">{valoare}</dd>
              </div>
            ))}
          </dl>
        )}
        {apa.buletinFisier && (
          <a href={urlFisier(apa.buletinFisier)} className="mt-3 flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
            {t.buletin}
          </a>
        )}
        <LegaturaSectiune href={rute.despre.cale} className="mt-1">
          {t.despre}
        </LegaturaSectiune>
      </div>
      <div className="col-span-12 lg:col-span-8">
        <TabelCompozitie compozitie={apa.compozitie} texte={dict.componente.compozitie} />
      </div>
    </section>
  );
}
