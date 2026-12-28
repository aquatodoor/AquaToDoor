/**
 * Trei pași pe aceeași linie de apă, apoi zonele de livrare cu cifrele lor,
 * aceleași ca la comandă.
 */
import { LegaturaSectiune } from "@/componente/acasa/Titlu";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import type { listaZone } from "@/lib/date/zone";
import { formatLei } from "@/lib/preturi/format";

type Zona = Awaited<ReturnType<typeof listaZone>>[number];

/** „Lu–Sâ 09:00–18:00”; zilele ne-consecutive se înșiră. */
function interval({ zile, deLa, panaLa }: Zona["intervale"][number], nume: string[]) {
  const ordonate = [...zile].sort((a, b) => a - b);
  const sir = ordonate.every((z, i) => i === 0 || z === ordonate[i - 1] + 1);
  const text =
    sir && ordonate.length > 2
      ? `${nume[ordonate[0] - 1]}–${nume[ordonate.at(-1)! - 1]}`
      : ordonate.map((z) => nume[z - 1]).join(", ");
  return `${text} ${deLa}–${panaLa}`;
}

export function CumFunctioneaza({ zone, dict }: { zone: Zona[]; dict: Dictionar }) {
  const t = dict.acasa.cum;
  const c = dict.componente;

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
            <ul className="mt-4 divide-y border-t border-t-ink">
              {zone.map((z) => (
                <li key={z.nume} className="grid gap-x-6 gap-y-3 py-4 lg:grid-cols-[2fr_3fr]">
                  <div>
                    <p className="font-bold">{z.nume}</p>
                    {z.localitati.length > 0 && <p className="text-sm text-ink-slab">{z.localitati.join(", ")}</p>}
                    {z.esteTest && <p className="text-xs text-avertizare">{dict.antet.deTest}</p>}
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-[1fr_1fr_1fr_2fr]">
                    {[
                      [t.cost, `${formatLei(z.cost)} ${c.moneda}`],
                      [t.gratuit, z.pragGratuit === null ? t.faraPrag : `${formatLei(z.pragGratuit)} ${c.moneda}`],
                      [t.termen, z.termen],
                      [t.intervale, z.intervale.map((i) => interval(i, t.zile)).join("; ")],
                    ].map(
                      ([nume, valoare]) =>
                        valoare && (
                          <div key={nume}>
                            <dt className="text-sm text-ink-slab">{nume}</dt>
                            <dd className="font-titlu text-lg leading-snug tabular-nums">{valoare}</dd>
                          </div>
                        ),
                    )}
                  </dl>
                </li>
              ))}
            </ul>
            <LegaturaSectiune href={rute.livrare.cale} className="mt-2">
              {t.conditii}
            </LegaturaSectiune>
          </div>
        )}
      </div>
    </section>
  );
}
