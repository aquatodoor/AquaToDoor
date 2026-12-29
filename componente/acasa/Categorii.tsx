/**
 * Categoriile ca un raft: primele trei mari, de lățimi diferite, restul pe un
 * rând mai mic, toate așezate pe aceeași linie de jos, cu numele sub fotografie.
 */
import Link from "@/componente/magazin/Legatura";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import type { CategorieMeniu } from "@/componente/magazin/ListaCategorii";
import { Fotografie } from "@/componente/magazin/Vitrina";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { cx } from "@/lib/cx";
import { formatLei } from "@/lib/preturi/format";

export function Categorii({ categorii, dict }: { categorii: CategorieMeniu[]; dict: Dictionar }) {
  const t = dict.acasa.categorii;
  const rest = categorii.length - 3;
  const lateRest = rest === 1 ? "lg:col-span-5" : rest === 2 ? "lg:col-span-6" : rest % 3 === 0 ? "lg:col-span-4" : "lg:col-span-3";
  return (
    <section aria-labelledby="categorii-titlu" className="cadru py-12 lg:py-24">
      <TitluSectiune id="categorii-titlu" titlu={t.titlu} />
      <ul className="mt-8 grid grid-cols-2 items-end gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-12">
        {/* lățimi diferite, ca pe un raft: fotografiile rămân întregi, 4:5 */}
        {categorii.map((categorie, i) => (
          <li key={categorie.slug} className={cx("min-w-0", i === 0 ? "col-span-2 lg:col-span-5" : i === 1 ? "lg:col-span-4" : i === 2 ? "lg:col-span-3" : lateRest)}>
            <Link href={`${rute.produse.cale}/${categorie.slug}`} className="group block">
              <span className="block aspect-4/5 overflow-hidden rounded-card bg-spuma [&>img]:size-full [&>img]:object-cover [&>img]:transition-transform [&>img]:duration-500 [&>img]:ease-apa group-hover:[&>img]:scale-[1.03]">
                {/* numele de dedesubt este textul legăturii */}
                <Fotografie
                  imagine={categorie.imagine && { ...categorie.imagine, alt: "" }}
                  sizes={i === 0 ? "(width >= 80rem) 31rem, (width >= 64rem) 40vw, 92vw" : "(width >= 80rem) 25rem, (width >= 64rem) 31vw, 46vw"}
                />
              </span>
              <h3 className={cx("mt-4 leading-snug group-hover:text-primary", i === 0 ? "text-2xl" : "text-lg sm:text-xl")}>
                {categorie.nume}
              </h3>
              <span className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-sm">
                {categorie.dePret !== null && <span className="text-ink-slab">{t.deLa.replace("{pret}", formatLei(categorie.dePret))}</span>}
                <span aria-hidden className="inline-flex min-h-8 items-center gap-2 font-bold text-primary">
                  {t.vezi}
                  <Iconita nume="sageata" className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
