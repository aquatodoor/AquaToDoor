import Link from "@/componente/magazin/Legatura";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { Iconita } from "@/componente/ui/Iconita";
import { firimituri } from "@/lib/seo/date-structurate";

/** Ultimul element este pagina curentă. Pune și `BreadcrumbList`, cu aceleași elemente. */
export function Breadcrumb({
  eticheta,
  elemente,
  structurat = true,
}: {
  eticheta: string;
  elemente: { nume: string; href?: string }[];
  /** `false` numai pentru exemple, care nu descriu pagina curentă. */
  structurat?: boolean;
}) {
  return (
    <nav aria-label={eticheta}>
      {structurat && <DateStructurate noduri={[firimituri(elemente)]} />}
      <ol className="flex flex-wrap items-center gap-x-2 text-sm">
        {elemente.map((element, i) => (
          <li key={element.nume} className="flex min-w-0 items-center gap-2">
            {i > 0 && <Iconita nume="chevron-dreapta" className="size-4 text-ink-slab" />}
            {element.href && i < elemente.length - 1 ? (
              <Link
                href={element.href}
                className="inline-flex min-h-11 min-w-11 items-center justify-center wrap-anywhere text-ink underline-offset-4 hover:text-primary hover:underline active:text-primary-hover"
              >
                {element.nume}
              </Link>
            ) : (
              <span aria-current="page" className="inline-flex min-h-11 min-w-0 items-center wrap-anywhere text-ink-slab">
                {element.nume}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
