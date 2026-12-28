/** Liniile și totalurile unei comenzi, cu sumele primite de la server. */
import { panou as t } from "@/dictionare/panou";
import { formatLei } from "@/lib/preturi/format";

type Linie = { nume: string; cantitate: number; pretUnitar: number; total: number; oferta?: string | null };

export function TotaluriComanda({
  linii,
  subtotal,
  reducere,
  costLivrare,
  garantii,
  total,
}: {
  linii: Linie[];
  subtotal: number;
  reducere: number;
  costLivrare: number;
  garantii: number;
  total: number;
}) {
  const lei = (bani: number) => `${formatLei(bani)} ${t.comun.moneda}`;
  const sume: [string, string, boolean][] = [
    [t.comenzi.subtotal, lei(subtotal), true],
    [t.comenzi.reducere, `−${lei(reducere)}`, reducere > 0],
    [t.comenzi.costLivrare, lei(costLivrare), true],
    [t.comenzi.garantii, lei(garantii), garantii > 0],
  ];
  return (
    <div className="space-y-3">
      <ul className="divide-y">
        {linii.map((l, i) => (
          <li key={i} className="flex items-start justify-between gap-4 py-2">
            <span className="min-w-0">
              <span className="block wrap-break-word">{l.nume}</span>
              <span className="block text-sm text-ink-slab tabular-nums">
                {l.cantitate} × {lei(l.pretUnitar)}
                {l.oferta ? ` · ${l.oferta}` : ""}
              </span>
            </span>
            <span className="shrink-0 font-bold tabular-nums">{lei(l.total)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-1 border-t pt-3 tabular-nums">
        {sume
          .filter(([, , arata]) => arata)
          .map(([eticheta, valoare]) => (
            <div key={eticheta} className="flex justify-between gap-4 text-sm">
              <dt className="text-ink-slab">{eticheta}</dt>
              <dd>{valoare}</dd>
            </div>
          ))}
        <div className="flex justify-between gap-4 pt-2 text-lg font-bold">
          <dt>{t.comenzi.deAchitat}</dt>
          <dd>{lei(total)}</dd>
        </div>
      </dl>
    </div>
  );
}
