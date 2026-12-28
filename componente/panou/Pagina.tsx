/** Elementele comune ale ecranelor din panou. Fără ornamente: titlu, text, casete. */
import Link from "next/link";
import { Iconita } from "@/componente/ui/Iconita";
import { panou as t } from "@/dictionare/panou";
import { cx } from "@/lib/cx";

export function AntetPagina({
  titlu,
  descriere,
  inapoi,
  actiuni,
}: {
  titlu: string;
  descriere?: string;
  /** Adresa listei din care s-a venit. */
  inapoi?: string;
  actiuni?: React.ReactNode;
}) {
  return (
    <header className="mb-6 space-y-3">
      {inapoi && (
        <Link href={inapoi} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-primary hover:text-primary-hover">
          <Iconita nume="chevron-dreapta" className="size-4 rotate-180" />
          {t.comun.inapoi}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl wrap-break-word">{titlu}</h1>
          {descriere && <p className="max-w-2xl text-ink-slab">{descriere}</p>}
        </div>
        {actiuni && <div className="flex flex-wrap gap-3">{actiuni}</div>}
      </div>
    </header>
  );
}

export function Caseta({
  titlu,
  ajutor,
  className,
  children,
}: {
  titlu?: string;
  ajutor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cx("rounded-card border bg-suprafata p-4 sm:p-6", className)}>
      {titlu && (
        <div className="mb-4 space-y-1">
          <h2 className="text-lg">{titlu}</h2>
          {ajutor && <p className="text-sm text-ink-slab">{ajutor}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

/** Rolul curent nu permite secțiunea; datele nu se citesc. */
export function Interzis() {
  return <AntetPagina titlu={t.interzis.titlu} descriere={t.interzis.text} />;
}

export function Negasit({ inapoi }: { inapoi: string }) {
  return <AntetPagina titlu={t.negasit.titlu} descriere={t.negasit.text} inapoi={inapoi} />;
}
