/**
 * Livrare și returnare. Cifrele de livrare vin din aceleași zone ca în coș,
 * garanțiile din produse. Scena de sus rămâne primul element întors
 * (componente/magazin/Continut.tsx).
 */
import type { Metadata } from "next";
import Image from "next/image";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import { fotografii } from "@/componente/grafica/fotografii";
import { FormularRetur } from "@/componente/livrare/FormularRetur";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { TabelZone } from "@/componente/magazin/TabelZone";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Buton } from "@/componente/ui/Buton";
import { getDictionar } from "@/dictionare";
import { ZILE_IN_AVANS } from "@/lib/comenzi/reguli";
import { contacte } from "@/lib/contacte";
import { cx } from "@/lib/cx";
import { garantiiAmbalaj } from "@/lib/date/in-limba";
import { listaZone, pragLivrare } from "@/lib/date/in-limba";
import { formatLei } from "@/lib/preturi/format";
import { ZILE_REVOCARE } from "@/lib/retur/formular";
import { metadataRuta } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("livrare");
}

export default async function LivrareSiReturnare() {
  const [dict, zone, prag, garantii] = await Promise.all([getDictionar(), listaZone(), pragLivrare(), garantiiAmbalaj()]);
  const t = dict.livrare;
  const zile = (text: string) => text.replace("{zile}", String(ZILE_REVOCARE));
  const { telefon, email, juridic } = contacte();
  const adresa = juridic.adresa;

  const fapte = [
    ...(prag && prag.suma > 0
      ? [{ nume: t.fapte.gratuit, valoare: `${t.fapte.deLa.replace("{suma}", formatLei(prag.suma))}${prag.zona ? ` (${prag.zona})` : ""}` }]
      : []),
    { nume: t.fapte.avans, valoare: t.fapte.avansValoare.replace("{zile}", String(ZILE_IN_AVANS)) },
    { nume: t.fapte.revocare, valoare: zile(t.fapte.revocareValoare) },
  ];
  const vanzator = [
    { nume: t.contact.denumire, valoare: juridic.denumire },
    { nume: t.contact.adresa, valoare: adresa },
    { nume: t.contact.telefon, valoare: telefon?.text, href: telefon?.href },
    { nume: t.contact.email, valoare: email, href: email && `mailto:${email}` },
  ].filter((r) => r.valoare);

  return (
    <>
      <section data-loc-scena="livrare" aria-labelledby="livrare-titlu" className="relative overflow-hidden bg-linear-to-b from-apa-lumina/80 to-apa-lumina/45">
        <div className="cadru pt-[calc(0.5rem+var(--sub-antet,0px))] pb-8 lg:pt-[calc(1.5rem+var(--sub-antet,0px))] lg:pb-12">
          <Breadcrumb {...urmaDe(dict, { nume: dict.pagini.livrare })} />
          <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-end gap-x-3 pt-3 sm:grid-cols-[minmax(0,1fr)_14rem] lg:grid-cols-12 lg:gap-x-8">
            <div className="space-y-4 self-center lg:col-span-7">
              <h1 id="livrare-titlu" className="text-4xl lg:text-5xl">
                {dict.pagini.livrare}
              </h1>
              <p className="max-w-md lg:text-lg">{t.introducere}</p>
            </div>
            <Image
              src={fotografii.bidon}
              alt={dict.componente.fotografii.bidon}
              sizes="(width >= 64rem) 22rem, (width >= 40rem) 14rem, 6.5rem"
              quality={85}
              loading="eager"
              fetchPriority="high"
              className="aspect-4/5 w-full mask-radial-[60%_56%] mask-radial-from-70% mask-x-from-70% mask-y-from-85% object-cover lg:col-span-4 lg:col-start-9 lg:max-h-96"
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Buton href="#zone" varianta="principal" marime="mare">
              {t.laZone}
            </Buton>
            <Buton href="#retur" varianta="secundar" marime="mare">
              {t.laRetur}
            </Buton>
          </div>
          <dl className="mt-8 grid gap-x-8 border-t border-ink sm:auto-cols-fr sm:grid-flow-col">
            {fapte.map((f) => (
              <div key={f.nume} className="border-b py-4 sm:border-b-0">
                <dt className="text-sm text-ink-slab">{f.nume}</dt>
                <dd className="font-titlu text-2xl tabular-nums">{f.valoare}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="zone" aria-labelledby="zone-titlu" className="cadru grila scroll-mt-4 gap-y-6 py-12 lg:py-24">
        <TitluSectiune id="zone-titlu" titlu={t.zone.titlu} text={t.zone.text} className="col-span-12 self-start lg:col-span-4" />
        <div className="col-span-12 lg:col-span-8">
          {zone.length > 0 ? <TabelZone zone={zone} dict={dict} /> : <p className="border-t border-ink pt-4">{t.zone.fara}</p>}
          <ul className="mt-6 max-w-prose list-disc space-y-2 pl-5 text-sm">
            {t.zone.reguli.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>

      <div className="bg-nisip py-12 lg:py-20">
        <div className="cadru grid gap-10 lg:grid-cols-3 lg:gap-8">
          {[t.absent, t.deteriorat].map((bloc, i) => (
            <div key={bloc.titlu} className="border-t border-ink pt-4">
              <h2 className="text-3xl">{bloc.titlu}</h2>
              {i === 0 && <p className="mt-3">{t.absent.text}</p>}
              <ul className="mt-3 space-y-3">
                {bloc.elemente.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          ))}
          <div className="border-t border-ink pt-4">
            <h2 className="text-3xl">{t.ambalaj.titlu}</h2>
            <p className="mt-3">{garantii.length ? t.ambalaj.cu : t.ambalaj.fara}</p>
            {garantii.length > 0 && (
              <dl className="mt-3 divide-y border-y">
                {garantii.map((p) => (
                  <div key={p.slug} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
                    <dt>{p.nume}</dt>
                    <dd className="font-titlu text-lg tabular-nums">{t.ambalaj.bucata.replace("{suma}", formatLei(p.garantie))}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </div>

      <section aria-labelledby="revocare-titlu" className="cadru grila gap-y-8 py-12 lg:py-24">
        <TitluSectiune id="revocare-titlu" titlu={t.revocare.titlu} text={t.revocare.text} className="col-span-12 self-start lg:col-span-4">
          {t.revocare.proiect ? <p className="mt-4 max-w-md border-l-4 border-avertizare bg-fundal-avertizare px-4 py-3 text-sm">{t.revocare.proiect}</p> : null}
        </TitluSectiune>
        <div className="col-span-12 space-y-10 lg:col-span-8">
          {/* trei trepte de relief, ca un mal care coboară spre apă: termenele curg una după alta */}
          <ol className="grid gap-x-0 gap-y-4 sm:grid-cols-3">
            {t.revocare.etape.map((etapa, i) => (
              <li key={etapa.nume} className={cx("border-t-4 border-adanc pt-3 pr-5", ["", "sm:mt-8", "sm:mt-16"][i])}>
                <p className="font-titlu text-4xl text-primary tabular-nums">{zile(t.revocare.zileEtapa)}</p>
                <h3 className="mt-1 text-xl">{etapa.nume}</h3>
                <p className="mt-1">{zile(etapa.text)}</p>
              </li>
            ))}
          </ol>
          {[
            { titlu: t.revocare.conditiiTitlu, elemente: t.revocare.conditii },
            { titlu: t.revocare.exceptiiTitlu, elemente: t.revocare.exceptii },
          ].map((bloc) => (
            <div key={bloc.titlu}>
              <h3 className="text-2xl">{bloc.titlu}</h3>
              <ul className="mt-3 divide-y border-y border-t-ink">
                {bloc.elemente.map((e) => (
                  <li key={e} className="py-3">
                    {e}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="max-w-prose space-y-2 text-sm text-ink-slab">
            <p>{t.revocare.altfel}</p>
            <p>{t.revocare.firme}</p>
            <p>{t.revocare.sursa}</p>
          </div>
        </div>
      </section>

      <section id="retur" aria-labelledby="retur-titlu" className="scroll-mt-4 bg-spuma py-12 lg:py-24">
        <div className="cadru grila gap-y-6">
          <TitluSectiune id="retur-titlu" titlu={t.formular.titlu} text={t.formular.text} className="col-span-12 self-start lg:col-span-4">
            {vanzator.length > 0 && (
              <dl className="mt-6 space-y-2">
                {vanzator.map((r) => (
                  <div key={r.nume}>
                    <dt className="text-sm text-ink-slab">{r.nume}</dt>
                    <dd className="wrap-anywhere">
                      {r.href ? (
                        <a href={r.href} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">
                          {r.valoare}
                        </a>
                      ) : (
                        r.valoare
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </TitluSectiune>
          <div className="col-span-12 rounded-panou border bg-suprafata p-5 sm:p-8 lg:col-span-8">
            <FormularRetur texte={t.formular} />
          </div>
        </div>
      </section>
    </>
  );
}
