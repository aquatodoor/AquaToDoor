/**
 * Trei pași pe aceeași linie de apă, apoi zonele de livrare cu cifrele lor,
 * aceleași ca la comandă.
 */
import { LegaturaSectiune } from "@/componente/acasa/Titlu";
import { TabelZone } from "@/componente/magazin/TabelZone";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import type { listaZone } from "@/lib/date/zone";

export function CumFunctioneaza({ zone, dict }: { zone: Awaited<ReturnType<typeof listaZone>>; dict: Dictionar }) {
  const t = dict.acasa.cum;

  return (
    <section aria-labelledby="cum-titlu" className="bg-nisip py-12 lg:py-24">
      <div className="cadru">
        <h2 id="cum-titlu" className="text-3xl">
          {t.titlu}
        </h2>

        {/* linia: verticală pe telefon, orizontală de la tabletă; punctele sunt pe ea */}
        <ol className="mt-8 ml-1.5 border-l border-ink md:mt-12 md:ml-0 md:grid md:grid-cols-3 md:border-t md:border-l-0">
          {t.pasi.map((pas, i) => (
            <li
              key={pas.titlu}
              className="relative pb-8 pl-7 last:pb-0 before:absolute before:top-2 before:-left-[0.40625rem] before:size-3 before:rounded-full before:border-2 before:border-ink before:bg-nisip md:pt-8 md:pr-10 md:pb-0 md:pl-0 md:before:-top-[0.40625rem] md:before:left-0"
            >
              <h3 className="text-2xl">
                <span className="mr-3 text-primary tabular-nums">{i + 1}</span>
                {pas.titlu}
              </h3>
              <p className="mt-2 max-w-xs">{pas.text}</p>
            </li>
          ))}
        </ol>

        {zone.length > 0 && (
          <div className="mt-12 rounded-panou bg-suprafata p-5 sm:p-8 lg:mt-16">
            <h3 className="text-xl">{t.zone}</h3>
            <TabelZone zone={zone} dict={dict} />
            <LegaturaSectiune href={rute.livrare.cale} className="mt-2">
              {t.conditii}
            </LegaturaSectiune>
          </div>
        )}
      </div>
    </section>
  );
}
