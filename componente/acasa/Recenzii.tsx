/** Numai recenzii reale, aprobate. Fără ele, secțiunea nu apare. */
import Link from "@/componente/magazin/Legatura";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import type { Dictionar } from "@/dictionare/ro";
import type { listaRecenzii } from "@/lib/date/recenzii";

export function Recenzii({ recenzii, dict }: { recenzii: Awaited<ReturnType<typeof listaRecenzii>>; dict: Dictionar }) {
  const t = dict.acasa.recenzii;
  return (
    <section aria-labelledby="recenzii-titlu" className="cadru pt-12 lg:pt-24">
      <TitluSectiune id="recenzii-titlu" titlu={t.titlu} />
      <ul className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
        {recenzii.map((r) => (
          <li key={r.id} className="border-b pb-6">
            <p className="font-titlu text-xl">{r.text}</p>
            <p className="mt-3 text-sm text-ink-slab">
              <span className="font-bold text-ink">{r.autor}</span> · {t.nota.replace("{nota}", String(r.nota))}
              {r.produs && (
                <>
                  {" · "}
                  <Link href={`/produs/${r.produs.slug}`} className="underline underline-offset-4">
                    {r.produs.nume}
                  </Link>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
