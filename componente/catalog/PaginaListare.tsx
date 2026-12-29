/**
 * Lista tuturor produselor și o categorie: capul cu fotografia, categoriile,
 * grila cu filtre, apoi prețul pe litru, livrarea și textele din panou.
 */
import { getImageProps } from "next/image";
import Link from "@/componente/magazin/Legatura";
import { cuPretAcum, fapteComanda, textAdauga, textConfirmare, type ProdusAcasa } from "@/componente/acasa/date";
import { BannerPrincipal } from "@/componente/acasa/BannerPrincipal";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import { FiltreProduse } from "@/componente/catalog/FiltreProduse";
import { fotografii } from "@/componente/grafica/fotografii";
import { ButonCos } from "@/componente/magazin/ButonCos";
import { CardProdus } from "@/componente/magazin/CardProdus";
import { ListaCategorii } from "@/componente/magazin/ListaCategorii";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Fotografie, textePret } from "@/componente/magazin/Vitrina";
import { Acordeon } from "@/componente/ui/Acordeon";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Buton } from "@/componente/ui/Buton";
import { StareGoala } from "@/componente/ui/Stari";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { bannerActiv } from "@/lib/date/in-limba";
import { listaCategorii } from "@/lib/date/in-limba";
import { preturiCuOferta } from "@/lib/date/in-limba";
import type { ProdusLista } from "@/lib/date/in-limba";
import { listaZone, pragLivrare } from "@/lib/date/in-limba";
import { cx } from "@/lib/cx";
import { incape } from "@/lib/incape";
import { formatLei, formatMarime, pretPeLitru } from "@/lib/preturi/format";
import { urlFisier } from "@/lib/stocare/url";

const peLitru = (p: ProdusAcasa) => pretPeLitru(p.pretAcum, p.volumMl, p.unitati);

/** Fără fotografie în panou, randarea care seamănă cu ce e în listă. */
function fotografieCap(produse: ProdusAcasa[], dict: Dictionar) {
  const texte = dict.componente.fotografii;
  const apa = produse.filter((p) => p.volumMl > 0);
  if (!apa.length && produse[0]?.imagine) {
    return { src: urlFisier(produse[0].imagine.cheie), alt: produse[0].imagine.alt, lata: false, marime: produse[0].imagine };
  }
  if (apa.length && apa.every((p) => p.volumMl >= 5000)) {
    return { src: fotografii.ofertaBidoane, alt: texte.bidoane, lata: false };
  }
  if (apa.length && apa.every((p) => p.volumMl < 5000)) {
    return { src: fotografii.bannerBax, alt: texte.banner, lata: true };
  }
  return { src: fotografii.ofertaBirou, alt: texte.oferta, lata: false };
}

export async function PaginaListare({
  dict,
  urma,
  titlu,
  introducere,
  produse: lista,
  curenta,
  imagine,
  textJos,
  titluText,
  intrebari = [],
  titluIntrebari,
}: {
  dict: Dictionar;
  urma: ReturnType<typeof urmaDe> & { structurat?: boolean };
  titlu: string;
  introducere: string;
  produse: ProdusLista[];
  /** Slugul categoriei; fără el, lista tuturor produselor. */
  curenta?: string;
  /** Fotografia categoriei din panou. */
  imagine?: Parameters<typeof Fotografie>[0]["imagine"];
  textJos?: string | null;
  titluText?: string;
  intrebari?: { intrebare: string; raspuns: string }[];
  titluIntrebari?: string;
}) {
  const [preturi, categorii, zone, prag, banner] = await Promise.all([
    preturiCuOferta(),
    listaCategorii(),
    listaZone(),
    pragLivrare(),
    bannerActiv("produse-sus"),
  ]);
  const t = dict.catalog;
  const c = dict.componente;
  const produse = cuPretAcum(lista, preturi);
  const deVanzare = produse.some((p) => p.inStoc) ? produse.filter((p) => p.inStoc) : produse;
  const deTest = produse.some((p) => p.esteTest);
  const foto = fotografieCap(produse, dict);
  const lata = !imagine && foto.lata;
  const cap = getImageProps(
    imagine
      ? { src: urlFisier(imagine.cheie), width: imagine.latime, height: imagine.inaltime, alt: imagine.alt, sizes: "(width >= 64rem) 40rem, 100vw" }
      : {
          src: foto.src,
          alt: foto.alt,
          ...("marime" in foto && foto.marime ? { width: foto.marime.latime, height: foto.marime.inaltime } : {}),
          sizes: foto.lata ? "(width >= 80rem) 74rem, (width >= 64rem) 100vw, 170vw" : "(width >= 48rem) 42rem, 100vw",
        },
  ).props;
  // prețul tăiat este cel fără ofertă, nu un preț vechi
  const texteCard = { ...textePret(dict).produs, pretVechi: dict.acasa.rapida.faraOferta };
  const cuPret = deVanzare.filter((p) => p.pretAcum > 0);
  const apa = cuPret.filter((p) => p.volumMl > 0);
  const cifre = produse.length
    ? [
        { nume: t.cifre.produse, valoare: String(produse.length) },
        ...(cuPret.length ? [{ nume: t.cifre.deLa, valoare: `${formatLei(Math.min(...cuPret.map((p) => p.pretAcum)))} ${c.moneda}` }] : []),
        ...(apa.length ? [{ nume: t.cifre.peLitru, valoare: `${formatLei(Math.min(...apa.map(peLitru)))} ${c.moneda}` }] : []),
      ]
    : [];
  const dupaLitru = [...apa].sort((a, b) => peLitru(a) - peLitru(b));
  const celMaiScump = dupaLitru.length ? peLitru(dupaLitru[dupaLitru.length - 1]) : 0;
  const paragrafe = (textJos ?? "").split(/\n\s*\n/).filter((p) => p.trim());

  const legaturi = [
    { slug: undefined, href: rute.produse.cale, text: dict.pagini.produse },
    ...categorii.map((k) => ({ slug: k.slug, href: `${rute.produse.cale}/${k.slug}`, text: k.nume })),
  ];

  return (
    <div data-lat className="space-y-10 lg:space-y-16">
      <div className="space-y-3 sm:space-y-6">
        <div>
          <Breadcrumb {...urma} />

          {/* fondul iese din `cadru` cu cât e marginea lui, ca titlul să rămână aliniat cu sigla:
              sub 80rem e o bandă pe toată lățimea, iar peste, un panou */}
          <div
            className={cx(
              "relative -mx-(--margine) flex flex-col overflow-hidden bg-spuma [--margine:clamp(1rem,4vw,3rem)] sm:mt-2 lg:min-h-96 lg:justify-center min-[80rem]:rounded-panou",
              !lata && "md:justify-center",
            )}
          >
            <div className={cx("@container relative z-10 order-1 space-y-3 px-(--margine) py-4 sm:space-y-4 sm:py-8 lg:max-w-[48%] lg:py-8", !lata && "md:max-w-[50%] lg:max-w-[48%]")}>
              <h1
                className="titlu-incape text-balance sm:[--marime:var(--text-4xl)] sm:[--rand:var(--text-4xl--line-height)]"
                style={incape(titlu)}
              >
                {titlu}
              </h1>
              <p className="max-w-md sm:text-lg">{introducere}</p>
              {cifre.length > 0 && (
                <dl className="flex flex-wrap gap-x-8 gap-y-3 border-t border-ink pt-4">
                  {cifre.map((f) => (
                    <div key={f.nume} className="flex flex-col-reverse">
                      <dt className="text-sm text-ink-slab">{f.nume}</dt>
                      <dd className="font-titlu text-2xl whitespace-nowrap tabular-nums">{f.valoare}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {deTest && <p className="text-xs text-avertizare">{dict.comun.produsDeTest}</p>}
            </div>
            {/* sub 30rem nu apare și nu se descarcă: produsele, cu fotografiile lor, urcă pe primul ecran */}
            {/* randarea lată acoperă panoul de la `lg`; celelalte stau în dreapta textului de la `md` */}
            <picture
              className={cx(
                "order-2 block max-[30rem]:hidden",
                lata
                  ? "aspect-2/1 lg:absolute lg:inset-0 lg:aspect-auto"
                  : "aspect-5/3 md:absolute md:inset-y-0 md:right-0 md:left-[48%] md:aspect-auto md:mask-l-from-75% lg:left-[52%]",
              )}
            >
              <source media="(width < 30rem)" srcSet="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />
              <img
                {...cap}
                alt={cap.alt}
                loading="eager"
                fetchPriority="high"
                className={cx("size-full object-cover", lata ? "object-[85%_70%] lg:object-[100%_55%]" : "object-[50%_58%]")}
              />
            </picture>
          </div>
        </div>

        <nav aria-label={t.categorii}>
          {/* legături spre pagini proprii, nu filtre; pe telefon se trag cu degetul */}
          <ul className="-mx-1 flex gap-x-6 overflow-x-auto border-b px-1 lg:gap-x-10">
            {legaturi.map((l) => (
              <li key={l.href} className="shrink-0">
                <Link
                  href={l.href}
                  aria-current={l.slug === curenta ? "page" : undefined}
                  className="inline-flex min-h-12 items-center border-b-2 border-transparent font-bold whitespace-nowrap text-ink-slab hover:text-primary focus-visible:-outline-offset-2 aria-[current=page]:border-ink aria-[current=page]:text-ink"
                >
                  {l.text}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

      {banner && <BannerPrincipal banner={banner} dict={dict} compact />}

      <section aria-labelledby="lista-titlu">
        {/* titlul cardurilor este h3: între el și h1 trebuie un h2 */}
        <h2 id="lista-titlu" className="sr-only">
          {dict.sectiuni.produse}
        </h2>
        {produse.length ? (
          <FiltreProduse
            texte={t}
            litru={c.card.litru}
            produse={produse.map((p) => ({
              slug: p.slug,
              volumMl: p.volumMl,
              unitati: p.unitati,
              carbogazoasa: p.carbogazoasa,
              redus: p.pretAcum < p.pret,
              inStoc: p.inStoc,
              pret: p.pretAcum,
              peLitru: peLitru(p),
              card: (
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
                  texte={texteCard}
                  imagine={<Fotografie imagine={p.imagine} sizes="(width >= 80rem) 23rem, (width >= 64rem) 31vw, (width >= 30rem) 46vw, 7.5rem" />}
                  actiuni={<ButonCos slug={p.slug} nume={p.nume} texte={textAdauga(dict)} confirmare={textConfirmare(dict)} />}
                />
              ),
            }))}
          />
        ) : (
          <StareGoala
            titlu={t.faraProduse.titlu}
            text={t.faraProduse.text}
            className="rounded-card border bg-suprafata"
            actiune={
              curenta && (
                <Buton href={rute.produse.cale} varianta="secundar">
                  {t.faraProduse.actiune}
                </Buton>
              )
            }
          />
        )}
      </section>
      </div>

      <div className="grila gap-y-10">
        {dupaLitru.length > 1 && (
          <section aria-labelledby="litru-titlu" className="col-span-12 lg:col-span-7">
            <TitluSectiune id="litru-titlu" titlu={t.litru.titlu} text={t.litru.text} />
            <ol className="mt-4 divide-y border-b">
              {dupaLitru.map((p) => (
                <li key={p.slug} className="py-3">
                  <div className="flex items-baseline justify-between gap-4">
                    {/* fără legături: produsul are deja una pe cardul lui, mai sus */}
                    <span className="min-w-0 wrap-anywhere">
                      {p.nume}
                      <span className="block text-sm text-ink-slab">
                        {formatMarime(p.volumMl, p.unitati, c.card)}
                      </span>
                    </span>
                    <span className="font-titlu text-xl whitespace-nowrap tabular-nums">
                      {formatLei(peLitru(p))} {c.moneda}
                      <span className="text-sm text-ink-slab">{c.card.peLitru}</span>
                    </span>
                  </div>
                  {/* nivelul apei: lungimea este prețul pe litru față de cel mai mare din listă */}
                  <div aria-hidden className="mt-2 h-1.5 rounded-full bg-fundal-adanc">
                    <div className="h-full rounded-full bg-secondary" style={{ width: `${(peLitru(p) / celMaiScump) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section aria-labelledby="comanda-titlu" className={cx("col-span-12", dupaLitru.length > 1 ? "lg:col-span-4 lg:col-start-9" : "lg:col-span-7")}>
          <TitluSectiune id="comanda-titlu" titlu={t.comanda} />
          <dl className="mt-4 divide-y border-b">
            {fapteComanda(dict, zone, prag).map((f) => (
              <div key={f.nume} className="flex justify-between gap-6 py-3">
                <dt className="text-ink-slab">{f.nume}</dt>
                <dd className="text-right font-bold">
                  {f.href ? (
                    <a href={f.href} className="hover:text-primary">
                      {f.valoare}
                    </a>
                  ) : (
                    f.valoare
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <Link href={rute.livrare.cale} className="mt-3 inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
            {dict.navigare.livrare}
          </Link>
        </section>
      </div>

      {paragrafe.length > 0 && (
        <section aria-labelledby="text-titlu" className="grila gap-y-4">
          <div className="col-span-12 lg:col-span-4">
            <TitluSectiune id="text-titlu" titlu={titluText ?? t.text} />
          </div>
          <div className="col-span-12 space-y-4 lg:col-span-8 lg:border-t lg:pt-6">
            {paragrafe.map((p, i) => (
              <p key={i} className="max-w-prose whitespace-pre-line">
                {p}
              </p>
            ))}
          </div>
        </section>
      )}

      {intrebari.length > 0 && (
        <section aria-labelledby="intrebari-titlu" className="grila gap-y-6">
          <div className="col-span-12 lg:col-span-4">
            <TitluSectiune id="intrebari-titlu" titlu={titluIntrebari ?? t.intrebari} />
          </div>
          <div className="col-span-12 lg:col-span-8">
            <Acordeon grup="intrebari-lista" elemente={intrebari.map((i) => ({ titlu: i.intrebare, continut: <p>{i.raspuns}</p> }))} />
          </div>
        </section>
      )}

      {curenta && categorii.length > 1 && (
        <section aria-labelledby="alte-titlu" className="grila gap-y-6">
          <div className="col-span-12 lg:col-span-4">
            <TitluSectiune id="alte-titlu" titlu={t.alte} />
          </div>
          <div className="col-span-12 lg:col-span-8">
            <ListaCategorii dict={dict} fara={curenta} />
          </div>
        </section>
      )}
    </div>
  );
}
