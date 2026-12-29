/**
 * Lista articolelor: primul mare, cu imaginea lui, restul ca straturi despărțite
 * de linii. Un articol fără fotografie primește randarea temei, ca decor.
 */
import Image from "next/image";
import Link from "@/componente/magazin/Legatura";
import { fotografii } from "@/componente/grafica/fotografii";
import { Fotografie } from "@/componente/magazin/Vitrina";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import type { listaArticole } from "@/lib/date/articole";
import { cx } from "@/lib/cx";
import { incape } from "@/lib/incape";
import { formatData } from "@/lib/timp";

export type ArticolLista = Awaited<ReturnType<typeof listaArticole>>[number];

const decor: Record<string, keyof typeof fotografii> = {
  "consum-si-comanda": "bidonPahar",
  "eticheta-si-calitate": "sticla15",
  "pastrare-si-folosire": "bidon",
  "birouri-si-firme": "ofertaBirou",
};

export const fotografieTema = (categorie: string) => fotografii[decor[categorie] ?? "paharGol"];

function ImagineArticol({ articol, sizes, preload }: { articol: Pick<ArticolLista, "imagine" | "categorie">; sizes: string; preload?: boolean }) {
  return articol.imagine ? (
    <Fotografie imagine={articol.imagine} sizes={sizes} preload={preload} />
  ) : (
    <Image src={fotografieTema(articol.categorie.slug)} alt="" sizes={sizes} preload={preload} />
  );
}

export function ListaArticole({ articole, dict, mare = true, nivel: Titlu = "h2" }: { articole: ArticolLista[]; dict: Dictionar; mare?: boolean; nivel?: "h2" | "h3" }) {
  return (
    <ul className="border-t border-ink">
      {articole.map((a, i) => {
        const primul = mare && i === 0;
        return (
          <li key={a.slug} className="group relative border-b has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-primary">
            <article className={cx("grid gap-x-6 gap-y-4 py-6", primul ? "lg:grid-cols-12 lg:py-10" : "grid-cols-[minmax(0,1fr)_6rem] sm:grid-cols-[10rem_minmax(0,1fr)_12rem]")}>
              {!primul && (
                <p className="col-span-2 text-sm text-ink-slab sm:col-span-1 sm:row-start-1">
                  <span className="block font-bold text-ink">{a.categorie.nume}</span>
                  {a.publicatLa && <time dateTime={a.publicatLa}>{formatData(new Date(a.publicatLa), dict.limba)}</time>}
                </p>
              )}
              <div
                className={cx(
                  "overflow-hidden rounded-card bg-spuma [&>img]:size-full [&>img]:object-cover [&>img]:transition-transform [&>img]:duration-500 [&>img]:ease-apa group-hover:[&>img]:scale-[1.03]",
                  primul ? "aspect-4/3 sm:aspect-2/1 lg:col-span-7 lg:aspect-4/3 [&>img]:object-[50%_30%]" : "aspect-4/5 self-start sm:col-start-3 sm:row-start-1 sm:aspect-4/3",
                  !primul && "col-start-2 row-start-2",
                )}
              >
                <ImagineArticol articol={a} preload={primul} sizes={primul ? "(width >= 64rem) 44rem, 92vw" : "(width >= 40rem) 12rem, 6rem"} />
              </div>
              <div className={cx("@container min-w-0", primul ? "self-end lg:col-span-5" : "col-start-1 row-start-2 sm:col-start-2 sm:row-start-1")}>
                {primul && (
                  <p className="text-sm text-ink-slab">
                    <span className="font-bold text-ink">{a.categorie.nume}</span>
                    {a.publicatLa && (
                      <>
                        {" · "}
                        <time dateTime={a.publicatLa}>{formatData(new Date(a.publicatLa), dict.limba)}</time>
                      </>
                    )}
                  </p>
                )}
                <Titlu className={cx("titlu-incape mt-1", primul ? "[--marime:var(--text-3xl)] [--rand:1.2]" : "[--marime:var(--text-2xl)] [--rand:1.2]")} style={incape(a.titlu)}>
                  <Link href={`${rute.blog.cale}/${a.slug}`} className="outline-none! after:absolute after:inset-0 group-hover:text-primary">
                    {a.titlu}
                  </Link>
                </Titlu>
                <p className={cx("mt-2", primul ? "text-lg" : "max-sm:text-sm")}>{a.rezumat}</p>
                {a.esteTest && <p className="mt-2 text-xs text-avertizare">{dict.comun.articolDeTest}</p>}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

/** Categoriile cu articole, ca trepte numerotate; cea deschisă este marcată. */
export function TemeBlog({ dict, categorii, curenta }: { dict: Dictionar; categorii: { slug: string; nume: string; articole: number }[]; curenta?: string }) {
  if (!categorii.length) return null;
  return (
    <nav aria-label={dict.sectiuni.categoriiBlog}>
      <ul className="flex flex-wrap gap-x-6 border-t border-ink">
        {[{ slug: "", nume: dict.blog.toate, articole: 0 }, ...categorii].map((c) => (
          <li key={c.slug}>
            <Link
              href={c.slug ? `${rute.blog.cale}/categorie/${c.slug}` : rute.blog.cale}
              aria-current={(curenta ?? "") === c.slug ? "page" : undefined}
              className="flex min-h-11 items-center gap-1.5 border-t-4 border-transparent underline-offset-4 hover:text-primary hover:underline aria-[current=page]:border-adanc aria-[current=page]:font-bold"
            >
              {c.nume}
              {c.articole > 0 && <span className="text-sm text-ink-slab tabular-nums">{c.articole}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Numai categoriile care au ce arăta, cu numărul de articole. */
export const cuArticole = (categorii: { slug: string; nume: string }[], articole: ArticolLista[]) =>
  categorii
    .map((c) => ({ ...c, articole: articole.filter((a) => a.categorie.slug === c.slug).length }))
    .filter((c) => c.articole);

export function FaraArticole({ dict }: { dict: Dictionar }) {
  return (
    <div className="border-t border-ink py-6">
      <h2 className="text-2xl">{dict.blog.gol.titlu}</h2>
      <p className="mt-2 max-w-prose">{dict.blog.gol.text}</p>
      <ul className="mt-4 flex flex-wrap gap-x-6">
        {(["produse", "intrebari", "livrare"] as const).map((id) => (
          <li key={id}>
            <Link href={rute[id].cale} className="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
              {dict.pagini[id]}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
