"use client";
/** Antetul și meniul panoului. Pe telefon meniul se deschide din buton. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { iesi } from "@/app/(panou)/actiuni-cont";
import { Iconita } from "@/componente/ui/Iconita";
import { panou as t } from "@/dictionare/panou";
import { cx } from "@/lib/cx";

export type GrupMeniu = { titlu: string; legaturi: { cale: string; text: string }[] };

export function Cadru({
  grupuri,
  nume,
  rol,
  children,
}: {
  grupuri: GrupMeniu[];
  nume: string;
  rol: string;
  children: React.ReactNode;
}) {
  const cale = usePathname();
  // ținut minte pentru ce adresă s-a deschis: la orice navigare se închide singur
  const [deschisLa, setDeschisLa] = useState<string | null>(null);
  const deschis = deschisLa === cale;
  const activ = (spre: string) => (spre === "/panou" ? cale === spre : cale === spre || cale.startsWith(`${spre}/`));

  const legatura = (spre: string, text: string) => (
    <Link
      key={spre}
      href={spre}
      aria-current={activ(spre) ? "page" : undefined}
      onClick={() => setDeschisLa(null)}
      className={cx(
        "flex min-h-11 items-center rounded-camp border-l-4 px-3 text-sm lg:min-h-9",
        activ(spre) ? "border-primary bg-spuma font-bold" : "border-suprafata hover:bg-fundal",
      )}
    >
      {text}
    </Link>
  );

  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="border-b bg-suprafata lg:border-r lg:border-b-0">
        <div className="flex min-h-14 items-center justify-between gap-3 px-4 lg:px-5 lg:py-4">
          <Link href="/panou" className="font-titlu text-lg leading-snug">
            {t.titlu}
          </Link>
          <button
            type="button"
            aria-expanded={deschis}
            aria-controls="meniu-panou"
            onClick={() => setDeschisLa(deschis ? null : cale)}
            className="inline-flex min-h-11 items-center gap-2 rounded-control border px-3 text-sm font-bold lg:hidden"
          >
            <Iconita nume={deschis ? "inchide" : "meniu"} />
            {t.meniu}
          </button>
        </div>
        <nav
          id="meniu-panou"
          aria-label={t.navigare}
          className={cx("space-y-5 px-3 pb-6 lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto", !deschis && "max-lg:hidden")}
        >
          {grupuri.length > 0 && <div>{legatura("/panou", t.acasa)}</div>}
          {grupuri.map((grup) => (
            <div key={grup.titlu}>
              <p className="px-4 pb-1 text-xs font-bold tracking-wide text-ink-slab uppercase">{grup.titlu}</p>
              <div className="grid sm:max-lg:grid-cols-2">{grup.legaturi.map((l) => legatura(l.cale, l.text))}</div>
            </div>
          ))}
          <div className="space-y-2 border-t pt-4">
            <p className="px-4 text-sm">
              <span className="block font-bold wrap-break-word">{nume}</span>
              <span className="text-ink-slab">{rol}</span>
            </p>
            {legatura("/panou/cont", t.sectiuni.cont)}
            <Link href="/" className="flex min-h-11 items-center px-4 text-sm text-primary underline underline-offset-4 lg:min-h-9">
              {t.vezisite}
            </Link>
            <form action={iesi}>
              <button type="submit" className="min-h-11 px-4 text-sm font-bold text-ink underline underline-offset-4 lg:min-h-9">
                {t.iesi}
              </button>
            </form>
          </div>
        </nav>
      </aside>
      <main className="mx-auto w-full max-w-5xl min-w-0 px-4 py-6 sm:px-8 lg:py-8">{children}</main>
    </div>
  );
}
