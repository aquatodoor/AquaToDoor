import { cx } from "@/lib/cx";
import { incape } from "@/lib/incape";

/** O secțiune a paginii de componente: titlul în margine, piesele alături. */
export function Sectiune({
  id,
  titlu,
  nota,
  lata = false,
  className = "",
  children,
}: {
  id: string;
  titlu: string;
  nota: string;
  /** Piesele ocupă toată lățimea, sub titlu. */
  lata?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titlu`} className={`scroll-mt-8 py-14 md:py-24 ${className}`}>
      <div className="cadru grila gap-y-8">
        <header className={cx("@container col-span-12", lata ? "md:col-span-7" : "lg:col-span-3")}>
          <h2 id={`${id}-titlu`} className="titlu-incape" style={incape(titlu)}>
            {titlu}
          </h2>
          <p className="mt-3 max-w-md text-ink-slab">{nota}</p>
        </header>
        <div className={lata ? "col-span-12 min-w-0" : "col-span-12 min-w-0 lg:col-span-9"}>{children}</div>
      </div>
    </section>
  );
}
