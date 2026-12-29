/**
 * Vânzarea către firme. Scena de sus rămâne primul element întors (componente/
 * magazin/Continut.tsx), fiecare secțiune își pune singură `cadru`.
 */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/componente/magazin/Legatura";
import { LegaturaSectiune, TitluSectiune } from "@/componente/acasa/Titlu";
import { CalculatorFirme, type ProdusFirma } from "@/componente/companii/Calculator";
import { FormularOferta } from "@/componente/companii/FormularOferta";
import { fotografii } from "@/componente/grafica/fotografii";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { TabelZone } from "@/componente/magazin/TabelZone";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Buton } from "@/componente/ui/Buton";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { ZILE_IN_AVANS } from "@/lib/comenzi/reguli";
import { contacte } from "@/lib/contacte";
import { listaCategorii } from "@/lib/date/in-limba";
import { pretProdus } from "@/lib/date/in-limba";
import { listaProduse } from "@/lib/date/in-limba";
import { listaZone } from "@/lib/date/in-limba";
import { formatLei, pretPeLitru } from "@/lib/preturi/format";
import { metadataRuta } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("companii");
}

export default async function PentruCompanii() {
  const [dict, produse, categorii, zone] = await Promise.all([getDictionar(), listaProduse(), listaCategorii(), listaZone()]);
  const t = dict.firme;
  const moneda = dict.componente.moneda;
  const zile = (text: string) => text.replace("{zile}", String(ZILE_IN_AVANS));
  const { telefon } = contacte();

  const cuPret = (
    await Promise.all(produse.map(async (p) => ({ produs: p, pret: await pretProdus(p.slug) })))
  ).flatMap(({ produs, pret }) => (pret ? [{ produs, pret }] : []));
  // în calculator: întâi bidoanele, apoi cel mai mic preț pe litru
  const bidon = (p: (typeof produse)[number]) => p.volumMl >= 5000 && p.unitati === 1;
  const calculator: ProdusFirma[] = cuPret
    .filter(({ produs }) => produs.inStoc && produs.volumMl > 0)
    .sort(
      (a, b) =>
        Number(bidon(b.produs)) - Number(bidon(a.produs)) ||
        pretPeLitru(a.produs.pret, a.produs.volumMl, a.produs.unitati) - pretPeLitru(b.produs.pret, b.produs.volumMl, b.produs.unitati),
    )
    .slice(0, 3)
    .map(({ produs, pret }) => ({
      slug: produs.slug,
      nume: produs.nume,
      litri: (produs.volumMl * produs.unitati) / 1000,
      totaluri: pret.totaluri,
      trepte: pret.trepte,
      esteTest: produs.esteTest,
    }));
  const reduceri = cuPret.filter(({ produs, pret }) => produs.pret > 0 && produs.volumMl > 0 && pret.trepte.length > 1);

  return (
    <>
      <section data-loc-scena="companii" aria-labelledby="firme-titlu" className="relative overflow-hidden bg-linear-to-b from-apa-lumina/80 to-apa-lumina/45">
        <div className="cadru relative z-10 pt-[calc(0.5rem+var(--sub-antet,0px))] lg:flex lg:min-h-[clamp(36rem,46vw,46rem)] lg:flex-col lg:pt-[calc(1.5rem+var(--sub-antet,0px))]">
          <Breadcrumb {...urmaDe(dict, { nume: dict.pagini.companii })} />
          <div className="space-y-5 pt-3 lg:my-auto lg:max-w-md lg:pt-0 lg:pb-16 xl:max-w-lg">
            <h1 id="firme-titlu" className="text-4xl">
              {dict.pagini.companii}
            </h1>
            <p className="max-w-md text-lg lg:max-w-sm xl:max-w-md">{t.introducere}</p>
            <div className="flex flex-wrap gap-3">
              <Buton href="#cerere" varianta="cumpara" marime="mare">
                {t.cere}
              </Buton>
              {calculator.length > 0 && (
                <Buton href="#calculator" varianta="secundar" marime="mare">
                  {t.calculeaza}
                </Buton>
              )}
            </div>
          </div>
        </div>
        {/* randarea iese din grilă până la marginea ferestrei; marginile i se pierd în fond */}
        <Image
          src={fotografii.ofertaBirou}
          alt={dict.componente.fotografii.oferta}
          sizes="(width >= 64rem) 62vw, 100vw"
          quality={85}
          loading="eager"
          fetchPriority="high"
          className="mask-t-from-75% -mt-6 aspect-5/4 w-full object-cover sm:mt-0 sm:aspect-16/10 sm:object-[50%_70%] lg:absolute lg:right-0 lg:bottom-0 lg:aspect-5/4 lg:h-auto lg:max-h-full lg:w-[58%] lg:mask-l-from-90% lg:object-[50%_80%]"
        />
      </section>

      <div className="cadru">
        <dl className="grid grid-cols-2 gap-x-6 border-b border-ink lg:grid-cols-4">
          {t.fapte.map((f) => (
            <div key={f.nume} className="py-5">
              <dt className="text-sm text-ink-slab">{f.nume}</dt>
              <dd className="font-titlu text-xl">{zile(f.valoare)}</dd>
            </div>
          ))}
        </dl>
      </div>

      <section aria-labelledby="locuri-titlu" className="cadru grila gap-y-6 py-12 lg:py-24">
        <TitluSectiune id="locuri-titlu" titlu={t.locuri.titlu} text={t.locuri.text} className="col-span-12 self-start lg:col-span-4" />
        <ul className="col-span-12 divide-y border-b lg:col-span-8 lg:border-t lg:border-t-ink">
          {t.locuri.elemente.map((loc) => {
            const categorie = categorii.find((c) => c.slug === loc.categorie);
            return (
              <li key={loc.nume} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[12rem_1fr]">
                <h3 className="text-2xl">{loc.nume}</h3>
                <div>
                  <p className="max-w-prose">{loc.text}</p>
                  {categorie && (
                    <LegaturaSectiune href={`${rute.produse.cale}/${categorie.slug}`} className="text-sm">
                      {categorie.nume}
                    </LegaturaSectiune>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {calculator.length > 0 && (
        <section id="calculator" aria-labelledby="calculator-titlu" className="bg-spuma py-12 lg:py-24">
          <div className="cadru">
            <TitluSectiune id="calculator-titlu" titlu={t.calculator.titlu} text={t.calculator.text} className="mb-8 lg:mb-12" />
            <CalculatorFirme produse={calculator} texte={{ ...t.calculator, moneda, deTest: dict.comun.produsDeTest }} />
          </div>
        </section>
      )}

      <section aria-labelledby="reduceri-titlu" className="cadru grila gap-y-6 pt-12 lg:pt-24">
        <TitluSectiune
          id="reduceri-titlu"
          titlu={t.reduceri.titlu}
          text={reduceri.length ? t.reduceri.text : t.reduceri.fara}
          className="col-span-12 self-start lg:col-span-4"
        >
          <p className="mt-3 max-w-md text-sm text-ink-slab">{t.reduceri.nota}</p>
        </TitluSectiune>
        {reduceri.length > 0 && (
          <ul className="col-span-12 space-y-10 lg:col-span-8">
            {reduceri.map(({ produs, pret }) => (
              <li key={produs.slug}>
                <h3 className="text-xl">
                  <Link href={`/produs/${produs.slug}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:text-primary hover:underline">
                    {produs.nume}
                  </Link>
                </h3>
                {produs.esteTest && <p className="text-xs text-avertizare">{dict.comun.produsDeTest}</p>}
                {/* trepte de relief: cu cât prețul e mai mic, cu atât linia coboară */}
                <ol className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] items-start">
                  {pret.trepte.map((treapta) => (
                    <li
                      key={treapta.deLa}
                      className="border-t-2 border-adanc pt-3 pr-4"
                      style={{ marginTop: `${Math.min(6, (1 - treapta.unitar / pret.trepte[0].unitar) * 24)}rem` }}
                    >
                      <p className="text-sm text-ink-slab">
                        {treapta.deLa === 1 ? t.reduceri.bucata : t.reduceri.deLa.replace("{n}", String(treapta.deLa))}
                      </p>
                      <p className="font-titlu text-2xl whitespace-nowrap tabular-nums">
                        {formatLei(treapta.unitar)} {moneda}
                      </p>
                      <p className="text-sm text-ink-slab">
                        {t.reduceri.peLitru.replace("{pret}", formatLei(pretPeLitru(treapta.unitar, produs.volumMl, produs.unitati)))}
                      </p>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="conditii-titlu" className="cadru grila gap-y-6 py-12 lg:py-24">
        <TitluSectiune id="conditii-titlu" titlu={t.conditii.titlu} className="col-span-12 self-start lg:col-span-4">
          <LegaturaSectiune href={rute.livrare.cale} className="mt-3">
            {t.conditii.livrare}
          </LegaturaSectiune>
        </TitluSectiune>
        <div className="col-span-12 lg:col-span-8">
          <dl className="divide-y border-b lg:border-t lg:border-t-ink">
            {t.conditii.elemente.map((c) => (
              <div key={c.nume} className="grid gap-x-8 py-4 sm:grid-cols-[12rem_1fr]">
                <dt className="font-bold">{c.nume}</dt>
                <dd className="max-w-prose">{zile(c.text)}</dd>
              </div>
            ))}
          </dl>
          {zone.length > 0 && (
            <>
              <h3 className="mt-10 text-xl">{t.conditii.zone}</h3>
              <TabelZone zone={zone} dict={dict} />
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="pasi-titlu" className="bg-nisip py-12 lg:py-20">
        <div className="cadru">
          <h2 id="pasi-titlu" className="text-3xl">
            {t.pasi.titlu}
          </h2>
          {/* linia de apă care leagă pașii, ca pe prima pagină */}
          <ol className="mt-8 ml-1.5 border-l border-ink lg:mt-12 lg:ml-0 lg:grid lg:grid-cols-4 lg:border-t lg:border-l-0">
            {t.pasi.elemente.map((pas, i) => (
              <li
                key={pas.titlu}
                className="relative pb-8 pl-7 last:pb-0 before:absolute before:top-2 before:-left-[0.40625rem] before:size-3 before:rounded-full before:border-2 before:border-ink before:bg-nisip lg:pt-8 lg:pr-8 lg:pb-0 lg:pl-0 lg:before:-top-[0.40625rem] lg:before:left-0"
              >
                <h3 className="text-2xl">
                  <span className="mr-3 text-primary tabular-nums">{i + 1}</span>
                  {pas.titlu}
                </h3>
                <p className="mt-2 max-w-xs">{pas.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="cerere" aria-labelledby="cerere-titlu" className="cadru grila scroll-mt-4 gap-y-6 py-12 lg:py-24">
        <TitluSectiune id="cerere-titlu" titlu={t.formular.titlu} text={t.formular.text} className="col-span-12 self-start lg:col-span-4">
          {telefon && (
            <p className="mt-6">
              <span className="block text-sm text-ink-slab">{t.formular.telefonDirect}</span>
              <a href={telefon.href} className="inline-flex min-h-11 items-center font-titlu text-2xl text-primary tabular-nums">
                {telefon.text}
              </a>
            </p>
          )}
        </TitluSectiune>
        <div className="col-span-12 rounded-panou border bg-suprafata p-5 sm:p-8 lg:col-span-8">
          <FormularOferta texte={t.formular} />
        </div>
      </section>
    </>
  );
}
