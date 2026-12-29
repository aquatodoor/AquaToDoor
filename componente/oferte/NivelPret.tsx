/**
 * Cele două prețuri ca nivel al apei: piatra plină este prețul fără ofertă, apa
 * cât plătești, iar locul rămas gol, cât economisești.
 */
import { formatLei } from "@/lib/preturi/format";

export function NivelPret({
  pret,
  lista,
  texte,
}: {
  /** Bani. */
  pret: number;
  lista: number;
  texte: { pretOferta: string; pretObisnuit: string; moneda: string };
}) {
  const randuri = [
    { nume: texte.pretObisnuit, suma: lista, apa: false },
    { nume: texte.pretOferta, suma: pret, apa: true },
  ];
  return (
    <dl className="space-y-3">
      {randuri.map((r) => (
        <div key={r.nume} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 gap-y-1">
          <dt className="text-sm text-ink-slab">{r.nume}</dt>
          <dd className="text-sm font-bold whitespace-nowrap tabular-nums">
            {formatLei(r.suma)} {texte.moneda}
          </dd>
          <dd
            aria-hidden
            className={`col-span-2 h-3 overflow-hidden rounded-full ${r.apa ? "border border-dashed border-succes" : "bg-piatra-umbra"}`}
          >
            {r.apa && <div className="h-full rounded-full bg-secondary" style={{ width: `${(r.suma / lista) * 100}%` }} />}
          </dd>
        </div>
      ))}
    </dl>
  );
}
