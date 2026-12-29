import Link from "@/componente/magazin/Legatura";
import { LegaturaSectiune, TitluSectiune } from "@/componente/acasa/Titlu";
import { Fotografie } from "@/componente/magazin/Vitrina";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import type { listaArticole } from "@/lib/date/articole";
import { formatData } from "@/lib/timp";

export function ArticoleRecente({ articole, dict }: { articole: Awaited<ReturnType<typeof listaArticole>>; dict: Dictionar }) {
  const t = dict.acasa.articole;
  return (
    <section aria-labelledby="articole-titlu" className="cadru grila gap-y-6 pt-12 lg:pt-24">
      <div className="col-span-12 lg:col-span-4">
        <TitluSectiune id="articole-titlu" titlu={t.titlu} />
        <LegaturaSectiune href={rute.blog.cale} className="mt-3">
          {t.toate}
        </LegaturaSectiune>
      </div>
      <ul className="col-span-12 divide-y border-y border-t-ink lg:col-span-8">
        {articole.map((a) => (
          <li key={a.slug}>
            <Link href={`${rute.blog.cale}/${a.slug}`} className="group flex items-start gap-5 py-5">
              <span className="min-w-0 flex-1">
                {a.publicatLa && (
                  <time dateTime={a.publicatLa} className="text-sm text-ink-slab">
                    {formatData(new Date(a.publicatLa), dict.limba)}
                  </time>
                )}
                <h3 className="text-xl group-hover:text-primary">{a.titlu}</h3>
                <span className="mt-1 block max-w-prose text-ink-slab">{a.rezumat}</span>
                {a.esteTest && <span className="mt-1 block text-xs text-avertizare">{dict.comun.articolDeTest}</span>}
              </span>
              {a.imagine && (
                <span className="block aspect-4/3 w-24 shrink-0 overflow-hidden rounded-camp bg-spuma sm:w-40 [&>img]:size-full [&>img]:object-cover">
                  <Fotografie imagine={{ ...a.imagine, alt: "" }} sizes="10rem" />
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
