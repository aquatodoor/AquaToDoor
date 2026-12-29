/** Rândurile coșului: aceleași în sertar și pe pagina /cos. */
import Link from "@/componente/magazin/Legatura";
import { Iconita } from "@/componente/ui/Iconita";
import { SelectorCantitate, type TexteCantitate } from "@/componente/ui/SelectorCantitate";
import { MAXIM_BUCATI } from "@/lib/cos/reguli";
import { formatLei } from "@/lib/preturi/format";

export type LinieSertar = {
  id: string;
  nume: string;
  /** Pagina produsului. */
  href?: string;
  detalii: string;
  /** Fotografia produsului, mică. */
  imagine: React.ReactNode;
  /** Totalul liniei, în bani. */
  total: number;
  cantitate: number;
};

export function LiniiCos({
  linii,
  texte,
  laCantitate,
  laStergere,
}: {
  linii: LinieSertar[];
  texte: { moneda: string; elimina: string; cantitate: TexteCantitate };
  laCantitate: (id: string, cantitate: number) => void;
  laStergere: (id: string, pozitie: number) => void;
}) {
  return (
    <ul>
      {linii.map((linie, pozitie) => (
        <li key={linie.id} data-linie tabIndex={-1} className="flex gap-4 border-b py-4 -outline-offset-2!">
          <div className="h-20 w-16 shrink-0 overflow-hidden rounded-camp bg-spuma [&>img]:size-full [&>img]:object-cover">{linie.imagine}</div>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-titlu leading-snug">
                  {linie.href ? (
                    <Link href={linie.href} className="underline-offset-4 hover:text-primary hover:underline">
                      {linie.nume}
                    </Link>
                  ) : (
                    linie.nume
                  )}
                </p>
                <p className="text-sm text-ink-slab">{linie.detalii}</p>
              </div>
              <button
                type="button"
                onClick={() => laStergere(linie.id, pozitie)}
                aria-label={`${texte.elimina}: ${linie.nume}`}
                className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-slab hover:bg-fundal-eroare hover:text-eroare active:scale-90"
              >
                <Iconita nume="sterge" className="size-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <SelectorCantitate
                texte={texte.cantitate}
                valoare={linie.cantitate}
                maxim={MAXIM_BUCATI}
                laSchimbare={(n) => laCantitate(linie.id, n)}
              />
              <p className="ml-auto font-titlu text-lg whitespace-nowrap tabular-nums">
                {formatLei(linie.total)} {texte.moneda}
              </p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
