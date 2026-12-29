import type { Metadata } from "next";
import Link from "@/componente/magazin/Legatura";
import { notFound, permanentRedirect } from "next/navigation";
import { cuPretAcum, textAdauga, textConfirmare, type ProdusAcasa } from "@/componente/acasa/date";
import { LegaturaSectiune, TitluSectiune } from "@/componente/acasa/Titlu";
import { ButonCos } from "@/componente/magazin/ButonCos";
import { CardProdus } from "@/componente/magazin/CardProdus";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { TabelCompozitie } from "@/componente/magazin/TabelCompozitie";
import { TabelZone } from "@/componente/magazin/TabelZone";
import { Fotografie, textePret } from "@/componente/magazin/Vitrina";
import { PanaLa } from "@/componente/oferte/PanaLa";
import { Cumparare } from "@/componente/produs/Cumparare";
import { Galerie } from "@/componente/produs/Galerie";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { Buton } from "@/componente/ui/Buton";
import { Acordeon } from "@/componente/ui/Acordeon";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import { site } from "@/config/site";
import { getDictionar } from "@/dictionare";
import { completat, contacte } from "@/lib/contacte";
import { preturiCuOferta, pretProdus } from "@/lib/date/in-limba";
import { parametriSlug } from "@/lib/date/parametri";
import { getProdus, listaProduse } from "@/lib/date/in-limba";
import { getRedirect } from "@/lib/date/redirecturi";
import { listaZone, pragLivrare } from "@/lib/date/in-limba";
import { incape } from "@/lib/incape";
import { formatLei, formatLitri } from "@/lib/preturi/format";
import { cantitate, pune } from "@/lib/seo/compune";
import { livrareDinZone, produs as produsStructurat } from "@/lib/seo/date-structurate";
import { metadataNegasit, metadataProdus } from "@/lib/seo/pagini";
import { urlFisier } from "@/lib/stocare/url";

export const ensureStatic = "navigation";
// Pagina așteaptă rezultatul întreg, ca 404 să fie cod real: nu validăm navigarea instant.
export const instant = false;

/** Câte produse se propun dedesubt. */
const ASOCIATE = 3;

export async function generateStaticParams() {
  const lista = await listaProduse();
  return parametriSlug(lista.map((element) => element.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/[limba]/produs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const produs = await getProdus(slug);
  if (!produs) return metadataNegasit();
  // descrierea din rezultate arată prețul de pe pagină, cu oferta
  const pret = await pretProdus(slug);
  return metadataProdus({ ...produs, pret: pret?.totaluri[0] ?? produs.pret });
}

export default async function Pagina({ params }: PageProps<"/[limba]/produs/[slug]">) {
  // verificarea rămâne în afara oricărui <Suspense>, ca 404 să fie cod real
  const { slug } = await params;
  const produs = await getProdus(slug);
  if (!produs) {
    // numai cereri fără parametri: pe celelalte le-a tratat deja Proxy
    const destinatie = await getRedirect(`/produs/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }

  const [dict, pret, zone, prag, toate, dinCategorie, preturi] = await Promise.all([
    getDictionar(),
    pretProdus(slug),
    listaZone(),
    pragLivrare(),
    listaProduse(),
    produs.categorie ? listaProduse(produs.categorie.slug) : [],
    preturiCuOferta(),
  ]);
  // ascuns între cele două citiri
  if (!pret) notFound();

  const t = dict.produs;
  const moneda = dict.componente.moneda;
  const lei = (bani: number) => (bani > 0 ? `${formatLei(bani)} ${moneda}` : dict.componente.card.laCerere);
  const laCerere = produs.pret <= 0;
  const { telefon } = contacte();
  const marime = cantitate(produs.volumMl, produs.unitati, dict);
  const zona = zone.find((z) => z.implicita) ?? zone[0];
  const urma = urmaDe(
    dict,
    { nume: dict.navigare.produse, href: rute.produse.cale },
    ...(produs.categorie ? [{ nume: produs.categorie.nume, href: `${rute.produse.cale}/${produs.categorie.slug}` }] : []),
    { nume: produs.nume },
  );

  // cele alese în panou, apoi din aceeași categorie, apoi restul
  const excluse = new Set([slug, ...produs.variante.map((v) => v.slug)]);
  const dupaStoc = (lista: typeof toate) => [...lista].sort((a, b) => Number(b.inStoc) - Number(a.inStoc) || Number(b.popular) - Number(a.popular));
  const ordine = [
    ...produs.asociate,
    ...[...dupaStoc(dinCategorie), ...dupaStoc(toate)].map((p) => p.slug).filter((s) => !excluse.has(s)),
  ];
  const asociate = cuPretAcum(
    [...new Set(ordine)].filter((s) => s !== slug).flatMap((s) => toate.find((p) => p.slug === s) ?? []).slice(0, ASOCIATE),
    preturi,
  );

  const marimi = [
    { slug, volumMl: produs.volumMl, unitati: produs.unitati, pret: pret.totaluri[0], curenta: true },
    ...produs.variante.map((v) => ({ ...v, pret: preturi[v.slug]?.pret ?? v.pret, curenta: false })),
  ].sort((a, b) => a.volumMl - b.volumMl || a.unitati - b.unitati);

  // codurile celorlalte mărimi stau în tabelul de sub descriere: în cutii rămân numai mărimea și prețul
  const alteCoduri = produs.familie ? produs.variante : [];

  const totalMl = produs.volumMl * produs.unitati;
  const intrebare = t.intrebare;
  const intrebari = [
    ...produs.intrebari.map((i) => ({ titlu: i.intrebare, continut: <p className="whitespace-pre-line">{i.raspuns}</p> })),
    ...(totalMl > 0 ? [{
      titlu: pune(intrebare.cat, { nume: produs.nume }),
      continut: (
        <p>
          {pune(produs.unitati > 1 ? intrebare.catMulte : intrebare.catUna, {
            n: String(produs.unitati),
            volum: formatLitri(produs.volumMl),
            litri: formatLitri(totalMl),
            pahare: String(Math.floor(totalMl / 250)),
          })}
        </p>
      ),
    }] : []),
    ...(zone.length
      ? [
          {
            titlu: intrebare.livrare,
            continut: (
              <>
                {zone.map((z) => (
                  <p key={z.nume}>
                    {pune(dict.acasa.intrebari.cost.zona, { zona: z.nume, cost: formatLei(z.cost), termen: z.termen })}
                  </p>
                ))}
              </>
            ),
          },
        ]
      : []),
    { titlu: intrebare.plata, continut: <p>{intrebare.plataRaspuns}</p> },
  ];

  const fapte = [
    ...(zona
      ? [{ nume: t.fapte.livrare, valoare: `${lei(zona.cost)}, ${zona.termen} (${zona.nume}${zona.esteTest ? `, ${dict.antet.deTest}` : ""})` }]
      : []),
    ...(prag && prag.suma > 0 ? [{ nume: t.fapte.gratuita, valoare: `${lei(prag.suma)}${prag.zona ? ` (${prag.zona})` : ""}` }] : []),
    { nume: t.fapte.plata, valoare: t.fapte.plataValoare },
    ...(produs.garantie > 0 ? [{ nume: t.fapte.garantie, valoare: pune(t.fapte.garantieValoare, { suma: formatLei(produs.garantie) }) }] : []),
  ];

  // dozatoarele, pompele și paharele au marca lor, nu pe a apei
  const eApa = produs.volumMl > 0;
  const marca = eApa ? completat(site.brand.nume) : produs.producator || undefined;
  const sursa = [
    ...(marca ? [{ nume: t.marca, valoare: marca }] : []),
    ...(produs.sursaApei ? [{ nume: t.sursa, valoare: produs.sursaApei }] : []),
    ...(eApa && produs.producator ? [{ nume: t.producator, valoare: produs.producator }] : []),
  ];

  const texteCard = { ...textePret(dict).produs, pretVechi: t.faraOferta };
  const imagini = produs.imagini.map((imagine, i) => ({
    cheie: imagine.cheie,
    mare: <Fotografie imagine={imagine} sizes="(width >= 64rem) 36rem, (width >= 48rem) 46vw, 100vw" preload={i === 0} />,
    mica: <Fotografie imagine={{ ...imagine, alt: "" }} sizes="5rem" />,
  }));

  const cumparare = (tablou: Pick<NonNullable<typeof pret>, "totaluri" | "trepte" | "oferte">, cheie: string) => (
    <Cumparare
      key={`${slug}-${cheie}`}
      slug={slug}
      nume={produs.nume}
      inStoc={produs.inStoc}
      volumMl={produs.volumMl}
      unitati={produs.unitati}
      pretLista={produs.pret}
      totaluri={tablou.totaluri}
      trepte={tablou.trepte}
      oferte={tablou.oferte.map((o) => ({ nume: o.nume, href: `${rute.oferte.cale}/${o.slug}` }))}
      garantie={produs.garantie}
      alteProduse={rute.produse.cale}
      texte={{
        moneda,
        peBucata: produs.unitati > 1 ? t.peSet : t.peBucata,
        peLitru: t.peLitru,
        peLitruScurt: `${moneda}${dict.componente.card.peLitru}`,
        faraOferta: t.faraOferta,
        oferta: t.oferta,
        trepte: t.trepte,
        treapta: t.treapta,
        treaptaUna: t.treaptaUna,
        total: t.total,
        totalFaraLitri: t.totalFaraLitri,
        garantie: t.garantie,
        faraLivrare: t.faraLivrare,
        bara: t.bara,
        inStoc: dict.componente.card.inStoc,
        alteProduse: t.alteProduse,
      }}
      adauga={{ ...textAdauga(dict), adauga: t.adauga }}
      confirmare={textConfirmare(dict)}
      cerere={{
        titlu: t.rapida.titlu,
        text: t.rapida.text,
        cerere: t.rapida.cerere,
        nume: t.rapida.nume,
        telefon: t.rapida.telefon,
        trimite: t.rapida.trimite,
        seTrimite: t.rapida.seTrimite,
        reusit: t.rapida.reusit,
        date: t.rapida.date,
        politica: t.rapida.politica,
      }}
    />
  );

  return (
    <article data-lat data-pagina-produs className="space-y-14 lg:space-y-24">
      <div className="space-y-4">
        <Breadcrumb structurat={!produs.esteTest} {...urma} />
        <DateStructurate
          noduri={produsStructurat(
            {
              ...produs,
              pret: pret.totaluri[0],
              descriere: produs.descriere || produs.rezumat,
              marime,
              marca,
              livrare: livrareDinZone(zone),
            },
            // numele familiei e scris în română, deci grupul nu se declară în altă limbă
            produs.familie && dict.limba === "ro" ? { familie: produs.familie, variante: produs.variante } : undefined,
          )}
        />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-8 lg:grid-cols-12 lg:gap-x-12">
          <div className="@container min-w-0 md:col-start-2 md:row-start-1 lg:col-start-7 lg:col-span-6 lg:max-w-xl">
            {marime && <p className="text-sm text-ink-slab">{marime}</p>}
            <h1 className="titlu-incape mt-1 sm:[--marime:var(--text-4xl)] sm:[--rand:var(--text-4xl--line-height)]" style={incape(produs.nume)}>
              {produs.nume}
            </h1>
            <p className="mt-3 text-sm text-ink-slab">{pune(t.cod, { sku: produs.sku })}</p>
            {produs.rezumat && <p className="mt-3 text-lg">{produs.rezumat}</p>}
            {produs.esteTest && (
              <p className="mt-3 border-l-4 border-avertizare bg-fundal-avertizare px-4 py-3">{dict.comun.produsDeTest}</p>
            )}
          </div>

          <div className="-mx-[max(1rem,4vw)] sm:mx-0 md:sticky md:top-4 md:col-start-1 md:row-span-2 md:row-start-1 md:self-start lg:top-[calc(var(--inaltime-antet)+1rem)] lg:col-span-6">
            {/* pe ecran lat fotografia nu trece de înălțimea ferestrei */}
            <div className="lg:max-w-[max(24rem,calc((100svh-var(--inaltime-antet)-9rem)*0.8))]">
              {imagini.length ? (
                <Galerie imagini={imagini} eticheta={t.galerie} fotografia={t.fotografia} />
              ) : (
                <div className="grid aspect-4/5 place-items-center bg-spuma sm:rounded-panou">
                  <Iconita nume="sticla" className="size-16 text-primary" />
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 space-y-5 md:col-start-2 md:row-start-2 lg:col-span-6 lg:col-start-7 lg:max-w-xl">
            {produs.familie && produs.variante.length > 0 && (
              <section className="space-y-2">
                <h2 className="font-sans text-sm font-bold tracking-normal">{pune(dict.sectiuni.alteMarimi, { familie: produs.familie })}</h2>
                <ul className="flex flex-wrap gap-2">
                  {marimi.map((m) => {
                    const continut = (
                      <>
                        <span className="font-bold">{cantitate(m.volumMl, m.unitati, dict)}</span>
                        <span className="text-sm tabular-nums">{lei(m.pret)}</span>
                      </>
                    );
                    const clasa = "flex h-full min-h-12 min-w-24 flex-col justify-center rounded-control border-2 bg-suprafata px-3 py-1";
                    return (
                      <li key={m.slug}>
                        {m.curenta ? (
                          <span aria-current="page" className={`${clasa} border-ink`}>
                            {continut}
                          </span>
                        ) : (
                          <Link href={`/produs/${m.slug}`} className={`${clasa} border-linie hover:border-primary`}>
                            {continut}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {laCerere ? (
              <section aria-labelledby="cerere-pret-titlu" className="space-y-4 border-y border-t-ink py-5">
                <h2 id="cerere-pret-titlu" className="text-3xl">
                  {dict.componente.card.laCerere}
                </h2>
                <p className="max-w-prose">{t.laCerere}</p>
                <div className="flex flex-wrap gap-3">
                  <Buton href={rute.contact.cale} varianta="cumpara" marime="mare">
                    {dict.componente.card.cerePret}
                  </Buton>
                  {telefon && (
                    <Buton href={telefon.href} varianta="secundar" marime="mare">
                      {telefon.text}
                    </Buton>
                  )}
                </div>
              </section>
            ) : pret.dupa ? (
              <PanaLa moment={pret.dupa.expiraLa} dupa={cumparare(pret.dupa, "dupa")}>
                {cumparare(pret, "acum")}
              </PanaLa>
            ) : (
              cumparare(pret, "acum")
            )}

            <dl className="divide-y border-y text-sm">
              {fapte.map((f) => (
                <div key={f.nume} className="flex justify-between gap-6 py-3">
                  <dt className="text-ink-slab">{f.nume}</dt>
                  <dd className="text-right font-bold">{f.valoare}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      <section aria-labelledby="descriere-titlu" className="grila gap-y-4">
        <TitluSectiune id="descriere-titlu" titlu={t.descriere} className="col-span-12 self-start lg:col-span-4" />
        <div className="col-span-12 space-y-6 border-t pt-4 lg:col-span-8 lg:border-t-ink lg:pt-6">
          <p className="max-w-prose text-lg whitespace-pre-line">{produs.descriere || produs.rezumat}</p>
          {(sursa.length > 0 || alteCoduri.length > 0) && (
            <dl className="max-w-prose divide-y border-y">
              {sursa.map((r) => (
                <div key={r.nume} className="flex flex-wrap justify-between gap-x-6 py-3">
                  <dt className="text-ink-slab">{r.nume}</dt>
                  <dd className="font-bold">{r.valoare}</dd>
                </div>
              ))}
              {alteCoduri.map((v) => (
                <div key={v.slug} data-varianta={v.slug} className="flex flex-wrap justify-between gap-x-6 py-3">
                  <dt className="text-ink-slab">{cantitate(v.volumMl, v.unitati, dict)}</dt>
                  <dd className="font-bold">{pune(t.cod, { sku: v.sku })}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {produs.volumMl > 0 && (
      <section aria-labelledby="compozitie-titlu" className="grila gap-y-4">
        <TitluSectiune id="compozitie-titlu" titlu={dict.componente.compozitie.titlu} className="col-span-12 self-start lg:col-span-4">
          {produs.buletinFisier && (
            <a
              href={urlFisier(produs.buletinFisier)}
              className="mt-3 inline-flex min-h-11 items-center gap-2 font-bold text-primary underline underline-offset-4"
            >
              <Iconita nume="document" className="size-4" />
              {t.buletin}
            </a>
          )}
        </TitluSectiune>
        <div className="col-span-12 lg:col-span-8">
          <TabelCompozitie compozitie={produs.compozitie ?? undefined} texte={dict.componente.compozitie} />
        </div>
      </section>
      )}

      <section aria-labelledby="livrare-titlu" className="rounded-panou bg-nisip p-5 sm:p-8 lg:p-10">
        <h2 id="livrare-titlu" className="text-3xl">
          {t.livrare}
        </h2>
        {zone.length > 0 ? <TabelZone zone={zone} dict={dict} /> : <p className="mt-3">{t.livrareNecunoscuta}</p>}
        <LegaturaSectiune href={rute.livrare.cale} className="mt-2">
          {t.fapte.toate}
        </LegaturaSectiune>
      </section>

      <section aria-labelledby="intrebari-titlu" className="grila gap-y-4">
        <TitluSectiune id="intrebari-titlu" titlu={t.intrebari} className="col-span-12 self-start lg:col-span-4" />
        <div className="col-span-12 lg:col-span-8">
          <Acordeon elemente={intrebari} />
        </div>
      </section>

      {asociate.length > 0 && (
        <section aria-labelledby="asociate-titlu">
          <TitluSectiune id="asociate-titlu" titlu={t.asociate} />
          <ul className="mt-6 grid grid-cols-1 gap-4 min-[30rem]:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {asociate.map((p: ProdusAcasa) => (
              <li key={p.slug}>
                <CardProdus
                  randPeTelefon
                  nume={p.nume}
                  href={`/produs/${p.slug}`}
                  volumMl={p.volumMl}
                  unitati={p.unitati}
                  pret={p.pretAcum}
                  pretVechi={p.pretAcum < p.pret ? p.pret : undefined}
                  expiraLa={p.expiraLa}
                  inStoc={p.inStoc}
                  deTest={p.esteTest}
                  imagine={<Fotografie imagine={p.imagine} sizes="(width >= 64rem) 24rem, (width >= 30rem) 45vw, 8rem" />}
                  texte={texteCard}
                  actiuni={<ButonCos slug={p.slug} nume={p.nume} texte={textAdauga(dict)} confirmare={textConfirmare(dict)} />}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
