/** Zonele de livrare cu cifrele lor, aceleași ca la comandă. */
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

export function TabelZone({ zone, dict }: { zone: Zona[]; dict: Dictionar }) {
  const t = dict.acasa.cum;
  const lei = (bani: number) => `${formatLei(bani)} ${dict.componente.moneda}`;

  return (
    <ul className="mt-4 divide-y border-t border-t-ink">
      {zone.map((z) => (
        <li key={z.nume} className="grid gap-x-6 gap-y-3 py-4 lg:grid-cols-[1fr_3fr]">
          <div>
            <p className="font-bold">{z.nume}</p>
            {z.localitati.length > 0 && <p className="text-sm text-ink-slab">{z.localitati.join(", ")}</p>}
            {z.comandaMinima > 0 && (
              <p className="text-sm text-ink-slab">
                {t.comandaMinima} {lei(z.comandaMinima)}
              </p>
            )}
            {z.esteTest && <p className="text-xs text-avertizare">{dict.antet.deTest}</p>}
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-[repeat(4,auto)] sm:justify-between">
            {[
              [t.cost, lei(z.cost)],
              [t.gratuit, z.pragGratuit === null ? t.faraPrag : lei(z.pragGratuit)],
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
  );
}
