/**
 * Întrebări și răspunsuri pe `<details>`: merge fără JavaScript, iar textul
 * ascuns rămâne în HTML. Cu același `grup`, se deschide unul singur.
 */
import { Iconita } from "@/componente/ui/Iconita";

export function Acordeon({
  elemente,
  grup,
}: {
  elemente: { titlu: string; continut: React.ReactNode; deschis?: boolean }[];
  grup?: string;
}) {
  return (
    <div className="border-t border-ink">
      {elemente.map((element) => (
        <details key={element.titlu} name={grup} open={element.deschis} className="group border-b">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 font-titlu text-lg transition-colors hover:text-primary active:text-primary-hover [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 wrap-anywhere">{element.titlu}</span>
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-linie-camp text-ink transition-transform duration-300 group-open:rotate-45 group-open:border-ink group-open:bg-ink group-open:text-suprafata"
            >
              <Iconita nume="plus" />
            </span>
          </summary>
          <div className="max-w-prose pr-14 pb-6 text-ink-slab group-open:animate-apare">{element.continut}</div>
        </details>
      ))}
    </div>
  );
}
