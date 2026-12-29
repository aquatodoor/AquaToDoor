/**
 * Categoriile ca drum mai departe (404, căutare fără rezultate): fotografia
 * primului produs, numele și prețul de pornire, din date.
 */
import Link from "@/componente/magazin/Legatura";
import { Fotografie } from "@/componente/magazin/Vitrina";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { listaCategorii } from "@/lib/date/in-limba";
import { listaProduse } from "@/lib/date/in-limba";
import { incape } from "@/lib/incape";
import { formatLei } from "@/lib/preturi/format";
import { cx } from "@/lib/cx";

/** Categoriile cu fotografia primului produs și prețul de pornire; și pentru meniuri. */
export async function categoriiCuPret() {
  return Promise.all(
    (await listaCategorii()).map(async (categorie) => {
      const produse = await listaProduse(categorie.slug);
      const cuPret = produse.map((p) => p.pret).filter((pret) => pret > 0);
      return {
        ...categorie,
        imagine: categorie.imagine ?? produse.find((p) => p.imagine)?.imagine ?? null,
        produse: produse.length,
        /** `null` și când toate produsele au preț la cerere. */
        dePret: cuPret.length ? Math.min(...cuPret) : null,
      };
    }),
  );
}

export type CategorieMeniu = Awaited<ReturnType<typeof categoriiCuPret>>[number];

export async function ListaCategorii({ dict, peRand = false, fara }: { dict: Dictionar; peRand?: boolean; fara?: string }) {
  const categorii = (await categoriiCuPret()).filter((c) => c.slug !== fara);

  return (
    <ul className={cx("divide-y border-y border-t-ink", peRand && "lg:grid lg:grid-cols-2 lg:gap-x-10")}>
      {categorii.map((categorie) => (
        <li key={categorie.slug}>
          <Link href={`${rute.produse.cale}/${categorie.slug}`} className="group flex items-center gap-5 py-4">
            <span className="block aspect-4/5 w-20 shrink-0 overflow-hidden rounded-camp bg-spuma [&>img]:size-full [&>img]:object-cover">
              {/* numele de alături este textul legăturii */}
              <Fotografie imagine={categorie.imagine && { ...categorie.imagine, alt: "" }} sizes="5rem" />
            </span>
            <span className="@container min-w-0 flex-1">
              <span
                className="titlu-incape block font-titlu text-balance wrap-break-word group-hover:text-primary [--marime:var(--text-xl)] [--minim:var(--text-sm)] [--rand:1.375]"
                style={incape(categorie.nume)}
              >
                {categorie.nume}
              </span>
              {categorie.dePret !== null && (
                <span className="mt-1 block text-sm text-ink-slab">
                  {dict.negasit.deLa.replace("{pret}", formatLei(categorie.dePret))}
                </span>
              )}
            </span>
            <Iconita nume="sageata" className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
