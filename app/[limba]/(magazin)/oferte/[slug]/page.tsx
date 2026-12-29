import type { Metadata } from "next";
import Link from "@/componente/magazin/Legatura";
import { notFound, permanentRedirect } from "next/navigation";
import { fapteComanda } from "@/componente/acasa/date";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Fotografie, ListaOferte, perioadaOfertei } from "@/componente/magazin/Vitrina";
import { CumparaOferta } from "@/componente/oferte/CumparaOferta";
import { NivelPret } from "@/componente/oferte/NivelPret";
import { PanaLa } from "@/componente/oferte/PanaLa";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Buton } from "@/componente/ui/Buton";
import { Epuizat, Reducere } from "@/componente/ui/Etichete";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { getOferta, listaOferte } from "@/lib/date/in-limba";
import { parametriSlug } from "@/lib/date/parametri";
import { getRedirect } from "@/lib/date/redirecturi";
import { listaZone, pragLivrare } from "@/lib/date/in-limba";
import { cx } from "@/lib/cx";
import { incape } from "@/lib/incape";
import { formatLei, formatLitri, procentReducere } from "@/lib/preturi/format";
import { pune } from "@/lib/seo/compune";
import { metadataNegasit, metadataOferta } from "@/lib/seo/pagini";

export const ensureStatic = "navigation";
// Pagina așteaptă rezultatul întreg, ca 404 să fie cod real: nu validăm navigarea instant.
export const instant = false;

export async function generateStaticParams() {
  const lista = await listaOferte();
  return parametriSlug(lista.map((element) => element.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/[limba]/oferte/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const oferta = await getOferta(slug);
  return oferta ? metadataOferta(oferta) : metadataNegasit();
}

export default async function Pagina({ params }: PageProps<"/[limba]/oferte/[slug]">) {
  // verificarea rămâne în afara oricărui <Suspense>, ca 404 să fie cod real
  const { slug } = await params;
  const oferta = await getOferta(slug);
  if (!oferta) {
    // numai cereri fără parametri: pe celelalte le-a tratat deja Proxy
    const destinatie = await getRedirect(`/oferte/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }

  const [dict, active, zone, prag] = await Promise.all([getDictionar(), listaOferte(), listaZone(), pragLivrare()]);
  const t = dict.oferte;
  const moneda = dict.componente.moneda;
  const lei = (bani: number) => `${formatLei(bani)} ${moneda}`;
  const altele = active.filter((o) => o.slug !== slug && o.pret !== null).slice(0, 3);

  const { pret, pretFaraOferta, produse, incheiata } = oferta;
  const deCumparat = !incheiata && pret !== null;
  const economie = deCumparat && pretFaraOferta !== null ? pretFaraOferta - pret : 0;
  const livrare = oferta.tip === "LIVRARE_GRATUITA";
  const zona = zone.find((z) => z.implicita) ?? zone[0];
  // „cumperi X, primești Y” pe mai multe produse: fiecare se cumpără separat, cu prețul lui
  const peRand = oferta.tip === "CUMPERI_X_PRIMESTI_Y" && produse.length > 1;
  // la pachet, produsele se cumpără numai împreună
  const butonPeRand = produse.length > 1 && oferta.tip !== "PRET_PACHET";
  const inStoc = produse.every((p) => p.inStoc);
  const linii = produse.map((p) => ({ slug: p.slug, cantitate: p.cantitate }));
  const textCumparare = {
    seAdauga: t.seAdauga,
    adaugat: t.adaugat,
    eroare: t.eroare,
    confirmareTitlu: dict.cos.adaugatTitlu,
    limitatTitlu: dict.cos.limitatTitlu,
    limitatText: dict.cos.limitatOferta,
    confirmareText: t.confirmareText,
  };
  const etichetaButon = butonPeRand ? t.adaugaToate : t.adauga;

  const stareIncheiata = (
    <div data-incheiata className="space-y-4 border-y border-t-ink py-6">
      <p className="flex items-center gap-2 font-titlu text-2xl">
        <Iconita nume="ceas" className="size-6 text-primary" />
        {t.incheiataTitlu}
      </p>
      <p className="max-w-md">{t.incheiataText}</p>
      <div className="flex flex-wrap gap-3">
        <Buton href={rute.oferte.cale} iconitaDupa="sageata">
          {dict.componente.oferta.alternative}
        </Buton>
        <Buton href={rute.produse.cale} varianta="secundar">
          {t.goalaActiune}
        </Buton>
      </div>
    </div>
  );

  return (
    // data-pagina-produs: aceleași locuri libere sub bara de cumpărare ca pe pagina de produs
    <article data-lat data-pagina-produs={deCumparat ? true : undefined} className="space-y-14 lg:space-y-24">
      <div className="space-y-4">
        <Breadcrumb
          structurat={!oferta.esteTest}
          {...urmaDe(dict, { nume: dict.navigare.oferte, href: rute.oferte.cale }, { nume: oferta.nume })}
        />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-8 lg:grid-cols-12 lg:gap-x-12">
          <header className="@container min-w-0 md:col-start-2 md:row-start-1 lg:col-span-5 lg:col-start-8">
            <p className="text-sm font-bold tracking-[0.14em] text-primary uppercase">{t.fel[oferta.tip]}</p>
            <h1 className="titlu-incape mt-2 sm:[--marime:var(--text-4xl)] sm:[--rand:var(--text-4xl--line-height)]" style={incape(oferta.nume)}>
              {oferta.nume}
            </h1>
            {oferta.rezumat && <p className="mt-3 text-lg">{oferta.rezumat}</p>}
            {oferta.esteTest && (
              <p className="mt-3 border-l-4 border-avertizare bg-fundal-avertizare px-4 py-3">{dict.comun.ofertaDeTest}</p>
            )}
          </header>

          <div className="-mx-[max(1rem,4vw)] sm:mx-0 md:sticky md:top-4 md:col-start-1 md:row-span-2 md:row-start-1 md:self-start lg:top-[calc(var(--inaltime-antet)+1rem)] lg:col-span-7">
            <div
              className={cx(
                "relative aspect-4/3 overflow-hidden bg-spuma sm:rounded-panou lg:aspect-5/4 [&>img]:size-full [&>img]:object-cover",
                incheiata && "opacity-55",
              )}
            >
              <Fotografie imagine={oferta.imagine} sizes="(width >= 80rem) 42rem, (width >= 48rem) 48vw, 100vw" preload />
              {economie > 0 && (
                <PanaLa moment={oferta.expiraLa}>
                  <Reducere
                    text={`−${procentReducere(pretFaraOferta!, pret!)}%`}
                    descriere={dict.componente.card.reducere.replace("{procent}", String(procentReducere(pretFaraOferta!, pret!)))}
                    className="absolute top-4 left-4"
                  />
                </PanaLa>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-6 md:col-start-2 md:row-start-2 lg:col-span-5 lg:col-start-8">
            {incheiata ? (
              stareIncheiata
            ) : (
              <PanaLa moment={oferta.expiraLa} dupa={stareIncheiata}>
                <div className="space-y-6">
                  {pret === null ? (
                    <p className="border-y py-4">{t.epuizat}</p>
                  ) : (
                    <>
                      {!peRand && (
                        <div className="space-y-4 border-y border-t-ink py-5">
                          {livrare ? (
                            <div className="space-y-1">
                              <p className="font-titlu text-3xl">{t.livrareGratuita}</p>
                              {zona && (
                                <p className="font-bold text-succes">
                                  {pune(t.livrareEconomie, { suma: formatLei(zona.cost), zona: zona.nume })}
                                </p>
                              )}
                            </div>
                          ) : null}
                          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                            <p>
                              <span className="block text-sm text-ink-slab">{dict.componente.oferta.pret}</span>
                              <span data-pret className="font-titlu text-5xl leading-none whitespace-nowrap tabular-nums">
                                {formatLei(pret)} <span className="text-xl">{moneda}</span>
                              </span>
                            </p>
                            {economie > 0 && (
                              <p data-economie className="text-xl font-bold text-succes">
                                {pune(t.economisesti, { suma: formatLei(economie) })}
                              </p>
                            )}
                          </div>
                          {economie > 0 && (
                            <NivelPret pret={pret} lista={pretFaraOferta!} texte={{ ...t, moneda }} />
                          )}
                        </div>
                      )}

                      <div>
                        <h2 className="font-sans text-sm font-bold tracking-normal">{dict.componente.oferta.contine}</h2>
                        <ul className="mt-2 divide-y border-y">
                          {oferta.include.map((element) => (
                            <li key={element} className="flex items-center gap-3 py-2">
                              <Iconita nume="bifa" className="size-4 text-primary" />
                              <span className="min-w-0">{element}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {!inStoc && <Epuizat text={t.epuizat} />}
                      {peRand ? (
                        <Buton href="#produse-oferta" varianta="cumpara" marime="mare" iconitaDupa="sageata" className="w-full">
                          {t.produse}
                        </Buton>
                      ) : (
                        inStoc && <CumparaOferta linii={linii} nume={oferta.nume} eticheta={etichetaButon} texte={textCumparare} />
                      )}
                    </>
                  )}

                  <dl className="space-y-3 text-sm">
                    <div className="flex gap-3">
                      <Iconita nume="calendar" className="mt-0.5 size-4 text-primary" />
                      <div>
                        <dt className="font-bold">{t.perioada}</dt>
                        <dd>{perioadaOfertei(dict, oferta)}</dd>
                      </div>
                    </div>
                    {oferta.conditii && (
                      <div className="flex gap-3">
                        <Iconita nume="info" className="mt-0.5 size-4 text-primary" />
                        <div>
                          <dt className="font-bold">{t.conditii}</dt>
                          <dd className="whitespace-pre-line">{oferta.conditii}</dd>
                        </div>
                      </div>
                    )}
                  </dl>

                  {pret !== null && !peRand && inStoc && (
                    <section
                      aria-label={t.bara}
                      className="fixed inset-x-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-20 border-t bg-suprafata py-2 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] shadow-medie scund:bottom-[calc(2.75rem+1px+env(safe-area-inset-bottom))] scund:py-1 lg:hidden"
                    >
                      <div className="mx-auto flex max-w-2xl items-center gap-3">
                        <p className="min-w-0 flex-1 leading-tight">
                          <span className="block font-titlu text-2xl whitespace-nowrap tabular-nums scund:text-lg">{lei(pret)}</span>
                          {economie > 0 && (
                            <span className="block truncate text-xs font-bold text-succes">
                              {pune(t.economisesti, { suma: formatLei(economie) })}
                            </span>
                          )}
                        </p>
                        <CumparaOferta
                          linii={linii}
                          nume={oferta.nume}
                          eticheta={dict.produs.adauga}
                          texte={textCumparare}
                          marime="mediu"
                          className="shrink-0"
                        />
                      </div>
                    </section>
                  )}
                </div>
              </PanaLa>
            )}
          </div>
        </div>
      </div>

      {produse.length > 0 && (
        <section id="produse-oferta" aria-labelledby="produse-titlu" className="grila scroll-mt-24 gap-y-4">
          <TitluSectiune id="produse-titlu" titlu={t.produse} className="col-span-12 self-start lg:col-span-4" />
          <ul className="col-span-12 divide-y border-b lg:col-span-8 lg:border-t lg:border-t-ink">
            {produse.map((p) => (
              <li key={p.slug} className="flex flex-wrap items-center gap-4 py-4">
                <div className="size-24 shrink-0 overflow-hidden rounded-card bg-spuma [&>img]:size-full [&>img]:object-cover">
                  <Fotografie imagine={p.imagine && { ...p.imagine, alt: "" }} sizes="6rem" />
                </div>
                <div className="min-w-0 flex-1 basis-40">
                  <h3 className="font-sans text-base font-bold tracking-normal">
                    <Link href={`/produs/${p.slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-primary hover:underline">
                      {p.nume}
                    </Link>
                  </h3>
                  <p className="text-sm text-ink-slab">
                    {p.unitati > 1 && `${p.unitati} × `}
                    {formatLitri(p.volumMl)} {dict.componente.card.litru}
                    {!incheiata && `, ${pune(t.bucati, { n: String(p.cantitate) })}`}
                  </p>
                </div>
                {deCumparat && (
                  <PanaLa moment={oferta.expiraLa}>
                    {/* la pachet prețul e al întregului, nu al fiecărui rând */}
                    {oferta.tip !== "PRET_PACHET" && !livrare && (
                      <p className="text-right">
                        <span className="block font-titlu text-2xl whitespace-nowrap tabular-nums">{lei(p.pret)}</span>
                        {p.pret < p.pretLista && (
                          <s className="text-sm whitespace-nowrap text-ink-slab tabular-nums">
                            <span className="sr-only">{dict.componente.oferta.pretFaraOferta} </span>
                            {lei(p.pretLista)}
                          </s>
                        )}
                      </p>
                    )}
                    {butonPeRand &&
                      (p.inStoc ? (
                        <CumparaOferta
                          linii={[{ slug: p.slug, cantitate: p.cantitate }]}
                          nume={`${p.cantitate} × ${p.nume}`}
                          eticheta={pune(t.adaugaRand, { n: String(p.cantitate) })}
                          texte={textCumparare}
                          marime="mediu"
                          varianta={peRand ? "cumpara" : "secundar"}
                          className="w-full sm:w-auto"
                        />
                      ) : (
                        <Epuizat text={t.produsEpuizat} />
                      ))}
                  </PanaLa>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {oferta.continut && (
        <section aria-labelledby="continut-titlu" className="grila gap-y-4">
          <TitluSectiune id="continut-titlu" titlu={t.continut} className="col-span-12 self-start lg:col-span-4" />
          <div className="col-span-12 border-t pt-4 lg:col-span-8 lg:border-t-ink lg:pt-6">
            <p className="max-w-prose text-lg whitespace-pre-line">{oferta.continut}</p>
          </div>
        </section>
      )}

      <section aria-labelledby="comanda-titlu" className="rounded-panou bg-nisip p-5 sm:p-8 lg:p-10">
        <h2 id="comanda-titlu" className="text-3xl">
          {t.comanda}
        </h2>
        <dl className="mt-4 grid gap-x-10 sm:grid-cols-2">
          {fapteComanda(dict, zone, prag).map((f) => (
            <div key={f.nume} className="flex justify-between gap-6 border-t py-3">
              <dt className="text-ink-slab">{f.nume}</dt>
              <dd className="text-right font-bold">
                {f.href ? <a href={f.href}>{f.valoare}</a> : f.valoare}
              </dd>
            </div>
          ))}
        </dl>
        <Link href={rute.livrare.cale} className="mt-2 inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
          {dict.navigare.livrare}
        </Link>
      </section>

      {altele.length > 0 && (
        <section aria-labelledby="alte-titlu" className="space-y-6">
          <TitluSectiune id="alte-titlu" titlu={t.alte} />
          <ListaOferte oferte={altele} dict={dict} faraTitlu />
        </section>
      )}
    </article>
  );
}
