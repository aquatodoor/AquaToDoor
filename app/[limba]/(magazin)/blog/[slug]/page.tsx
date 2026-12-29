import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cuPretAcum } from "@/componente/acasa/date";
import { fotografieTema, ListaArticole } from "@/componente/blog/Articole";
import { CapBlog } from "@/componente/blog/CapBlog";
import { Markdown } from "@/componente/blog/Markdown";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Fotografie, GrilaProduse } from "@/componente/magazin/Vitrina";
import { Cuprins } from "@/componente/ui/Cuprins";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { blocuri, sursa } from "@/lib/blog/markdown";
import { getArticol, listaArticole } from "@/lib/date/in-limba";
import { preturiCuOferta } from "@/lib/date/in-limba";
import { listaProduse } from "@/lib/date/in-limba";
import { parametriSlug } from "@/lib/date/parametri";
import { getRedirect } from "@/lib/date/redirecturi";
import { pune } from "@/lib/seo/compune";
import { articolBlog } from "@/lib/seo/date-structurate";
import { metadataArticol, metadataNegasit } from "@/lib/seo/pagini";
import { formatData } from "@/lib/timp";

export const ensureStatic = "navigation";
// Pagina așteaptă rezultatul întreg, ca 404 să fie cod real: nu validăm navigarea instant.
export const instant = false;

export async function generateStaticParams() {
  const lista = await listaArticole();
  return parametriSlug(lista.map((element) => element.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/[limba]/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const inregistrare = await getArticol(slug);
  return inregistrare ? metadataArticol(inregistrare) : metadataNegasit();
}

export default async function Pagina({ params }: PageProps<"/[limba]/blog/[slug]">) {
  // verificarea rămâne în afara oricărui <Suspense>, ca 404 să fie cod real
  const { slug } = await params;
  const inregistrare = await getArticol(slug);
  if (!inregistrare) {
    const destinatie = await getRedirect(`/blog/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }

  const [dict, toate, produse, preturi] = await Promise.all([getDictionar(), listaArticole(), listaProduse(), preturiCuOferta()]);
  const t = dict.articol;
  const publicat = inregistrare.publicatLa && formatData(new Date(inregistrare.publicatLa), dict.limba);
  const actualizat = formatData(new Date(inregistrare.actualizatLa), dict.limba);
  const text = blocuri(inregistrare.continut, { faraSurse: inregistrare.surse.length > 0 });
  const cuprins = text.flatMap((b) => (b.tip === "titlu" && b.nivel === 2 ? [{ id: b.id, titlu: b.text }] : []));
  // produsele alese în panou, în ordinea de acolo
  const relevante = cuPretAcum(
    inregistrare.produse.flatMap((s) => produse.find((p) => p.slug === s) ?? []),
    preturi,
  );
  // întâi din aceeași categorie, apoi cele mai noi din rest
  const altele = toate.filter((a) => a.slug !== inregistrare.slug);
  const aceeasi = (a: (typeof altele)[number]) => a.categorie.slug === inregistrare.categorie.slug;
  const asociate = [...altele.filter(aceeasi), ...altele.filter((a) => !aceeasi(a))].slice(0, 3);
  const { autor } = inregistrare;

  return (
    <>
      {dict.limba === "ro" && <link rel="alternate" type="application/rss+xml" title={dict.blog.rss.titlu} href="/blog/rss.xml" />}
      <CapBlog
        urma={{
          ...urmaDe(
            dict,
            { nume: dict.navigare.blog, href: rute.blog.cale },
            { nume: inregistrare.categorie.nume, href: `${rute.blog.cale}/categorie/${inregistrare.categorie.slug}` },
            { nume: inregistrare.titlu },
          ),
          structurat: !inregistrare.esteTest && !inregistrare.categorie.esteTest,
        }}
        titlu={inregistrare.titlu}
        text={inregistrare.rezumat}
        // fără fotografie, randarea temei stă în cap, întreagă, nu întinsă într-o bandă
        imagine={inregistrare.imagine ? undefined : fotografieTema(inregistrare.categorie.slug)}
      >
        <ul className="flex flex-wrap gap-x-5 gap-y-1 border-t border-ink pt-3 text-sm [&>li]:min-w-0">
          <li className="font-bold">{pune(t.autor, { nume: autor.nume })}</li>
          {publicat && <li>{pune(t.publicat, { data: publicat })}</li>}
          {actualizat !== publicat && <li>{pune(t.actualizat, { data: actualizat })}</li>}
        </ul>
        {inregistrare.esteTest && (
          <p className="max-w-xl border-l-4 border-avertizare bg-fundal-avertizare px-4 py-3 text-sm">{dict.comun.articolDeTest}</p>
        )}
      </CapBlog>

      <div className="cadru grila gap-y-10 py-8 lg:py-16">
        {inregistrare.imagine && (
          <div className="col-span-12 overflow-hidden rounded-card bg-spuma [&>img]:aspect-4/3 [&>img]:w-full [&>img]:object-cover sm:[&>img]:aspect-2/1">
            <Fotografie imagine={inregistrare.imagine} sizes="(width >= 80rem) 74rem, 92vw" preload />
          </div>
        )}

        {cuprins.length > 1 && (
          <div className="col-span-12 min-w-0 lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <Cuprins titlu={t.cuprins} sectiuni={cuprins} />
            </div>
          </div>
        )}

        <div className={`col-span-12 min-w-0 ${cuprins.length > 1 ? "lg:col-span-8" : "lg:col-span-8 lg:col-start-3"}`}>
          <article className="max-w-prose text-lg leading-relaxed">
            <Markdown blocuri={text} />
          </article>

          {inregistrare.surse.length > 0 && (
            <section aria-labelledby="surse-titlu" className="mt-10 max-w-prose rounded-panou bg-nisip p-5 sm:p-6">
              <h2 id="surse-titlu" className="text-xl">
                {t.surse}
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm wrap-anywhere">
                {inregistrare.surse.map(sursa).map((s) => (
                  <li key={s.text + s.href}>
                    {s.href ? (
                      <a href={s.href} rel="noopener" className="text-primary underline underline-offset-4 hover:text-primary-hover">
                        {s.text}
                      </a>
                    ) : (
                      s.text
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="mt-8 flex max-w-prose items-start gap-4 border-t border-ink pt-4">
            {autor.imagine && (
              <div className="size-16 shrink-0 overflow-hidden rounded-full bg-spuma [&>img]:size-full [&>img]:object-cover">
                <Fotografie imagine={autor.imagine} sizes="4rem" />
              </div>
            )}
            <div className="min-w-0">
              <p className="font-titlu text-xl">{autor.nume}</p>
              {autor.functie && <p className="text-sm text-ink-slab">{autor.functie}</p>}
              {autor.biografie && <p className="mt-2">{autor.biografie}</p>}
            </div>
          </div>
        </div>
      </div>

      {(relevante.length > 0 || asociate.length > 0) && (
        <div className="cadru space-y-12 pb-12 lg:pb-20">
          {relevante.length > 0 && (
            <section aria-labelledby="produse-articol" className="grila gap-y-6">
              <div className="col-span-12 border-t border-ink pt-4 lg:col-span-4">
                <h2 id="produse-articol" className="text-3xl">
                  {t.produse}
                </h2>
              </div>
              <div className="col-span-12 lg:col-span-8">
                <GrilaProduse produse={relevante} dict={dict} />
              </div>
            </section>
          )}
          {asociate.length > 0 && (
            <section aria-labelledby="asociate-titlu" className="space-y-4">
              <h2 id="asociate-titlu" className="text-3xl">
                {t.asociate}
              </h2>
              <ListaArticole articole={asociate} dict={dict} mare={false} nivel="h3" />
            </section>
          )}
        </div>
      )}
      <DateStructurate noduri={[articolBlog(inregistrare)]} />
    </>
  );
}
