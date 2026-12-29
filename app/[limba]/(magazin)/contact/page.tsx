/**
 * Contact: datele pe care le-a completat proprietarul (config/site.ts) și
 * formularul. Scena de sus rămâne primul element întors (componente/magazin/
 * Continut.tsx). Ce nu e completat nu apare deloc.
 */
import type { Metadata } from "next";
import Image from "next/image";
import { LegaturaSectiune, TitluSectiune } from "@/componente/acasa/Titlu";
import { FormularContact } from "@/componente/contact/FormularContact";
import { Harta } from "@/componente/contact/Harta";
import { fotografii } from "@/componente/grafica/fotografii";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { contacte } from "@/lib/contacte";
import { afacereLocala } from "@/lib/seo/date-structurate";
import { metadataRuta } from "@/lib/seo/metadata";

/** Aplicațiile de mesaje; celelalte rețele rămân în subsol. */
const MESAGERIE = ["Viber", "Telegram", "WhatsApp"];
/** Unde mai poate găsi răspunsul, în ordinea de pe ecran. */
const ALTELE = ["produse", "livrare", "companii", "intrebari"] as const;

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("contact");
}

export default async function Contact() {
  const dict = await getDictionar();
  const t = dict.contact;
  const { telefon, email, program, adresaPunctLucru, coordonate, retele } = contacte();
  const mesagerie = retele.filter((r) => MESAGERIE.includes(r.nume));
  const traseu =
    adresaPunctLucru &&
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordonate ? `${coordonate.lat},${coordonate.lon}` : adresaPunctLucru)}`;
  const areCai = Boolean(telefon || email || program || mesagerie.length);

  return (
    <>
      <section data-loc-scena="contact" aria-labelledby="contact-titlu" className="relative overflow-hidden bg-linear-to-b from-apa-lumina/80 to-apa-lumina/45">
        <div className="cadru pt-[calc(0.5rem+var(--sub-antet,0px))] pb-10 lg:pt-[calc(1.5rem+var(--sub-antet,0px))] lg:pb-16">
          <DateStructurate noduri={[afacereLocala()]} />
          <Breadcrumb {...urmaDe(dict, { nume: dict.pagini.contact })} />
          <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-x-3 gap-y-6 pt-3 sm:grid-cols-[minmax(0,1fr)_13rem] lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto] lg:gap-x-8 lg:pt-8">
            <div className="space-y-3 self-center lg:col-span-5 lg:space-y-5">
              <h1 id="contact-titlu" className="text-5xl">
                {dict.pagini.contact}
              </h1>
              <p className="max-w-sm lg:text-lg">{t.introducere}</p>
            </div>

            {/* reperul de mărime din fotografiile de produs; pe ecran lat stă jos, pe toată înălțimea rămasă */}
            <div className="self-end lg:relative lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:min-h-80 lg:self-stretch">
              <Image
                src={fotografii.bidonPahar}
                alt={dict.componente.fotografii.bidonPahar}
                sizes="(width >= 64rem) 30rem, (width >= 40rem) 13rem, 7.5rem"
                quality={85}
                loading="eager"
                fetchPriority="high"
                className="aspect-4/5 w-full mask-radial-[60%_56%] mask-radial-from-70% mask-x-from-70% mask-y-from-85% object-cover lg:absolute lg:bottom-0 lg:left-1/2 lg:h-full lg:max-h-128 lg:w-auto lg:max-w-full lg:-translate-x-1/2"
              />
            </div>

            {areCai && (
              <dl className="col-span-2 divide-y border-y border-t-ink lg:col-span-12 lg:row-start-3 lg:flex lg:flex-wrap lg:justify-between lg:gap-x-8 lg:divide-y-0 lg:border-b-0">
                {telefon && (
                  <div className="py-3">
                    <dt className="text-sm text-ink-slab">{t.telefon}</dt>
                    <dd>
                      <a href={telefon.href} className="inline-flex min-h-11 items-center gap-3 font-titlu text-3xl text-primary tabular-nums hover:text-primary-hover">
                        {telefon.text}
                      </a>
                    </dd>
                  </div>
                )}
                {email && (
                  <div className="py-3">
                    <dt className="text-sm text-ink-slab">{t.email}</dt>
                    <dd>
                      <a href={`mailto:${email}`} className="inline-flex min-h-11 items-center text-xl wrap-anywhere underline-offset-4 hover:text-primary hover:underline">
                        {email}
                      </a>
                    </dd>
                  </div>
                )}
                {mesagerie.length > 0 && (
                  <div className="py-3">
                    <dt className="text-sm text-ink-slab">{t.mesagerie}</dt>
                    <dd className="flex flex-wrap gap-2 pt-2">
                      {mesagerie.map((r) => (
                        <a
                          key={r.nume}
                          href={r.href}
                          rel="noopener"
                          className="inline-flex min-h-11 items-center rounded-control border border-ink bg-suprafata px-4 text-sm font-bold hover:bg-spuma"
                        >
                          {r.nume}
                        </a>
                      ))}
                    </dd>
                  </div>
                )}
                {program && (
                  <div className="py-3">
                    <dt className="text-sm text-ink-slab">{t.program}</dt>
                    <dd className="text-lg">{program}</dd>
                  </div>
                )}
              </dl>
            )}

            <div className="col-span-2 self-start rounded-panou border bg-suprafata p-5 shadow-medie sm:p-8 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
              <h2 className="mb-2 text-3xl">{t.formular.titlu}</h2>
              <FormularContact texte={t.formular} />
            </div>
          </div>
        </div>
      </section>

      {adresaPunctLucru && (
        <section aria-labelledby="loc-titlu" className="bg-nisip py-12 lg:py-20">
          <div className="cadru grila gap-y-6">
            <TitluSectiune id="loc-titlu" titlu={t.loc.titlu} className="col-span-12 self-start lg:col-span-4">
              <address className="mt-4 max-w-md font-titlu text-2xl wrap-anywhere not-italic">{adresaPunctLucru}</address>
              <a href={traseu} rel="noopener" className="mt-3 inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4 hover:text-primary-hover">
                {t.loc.traseu}
              </a>
            </TitluSectiune>
            {coordonate && (
              <div className="col-span-12 lg:col-span-8">
                <Harta {...coordonate} texte={t.loc} />
              </div>
            )}
          </div>
        </section>
      )}

      <section aria-labelledby="altele-titlu" className="cadru grila gap-y-6 pt-12 lg:pt-24">
        <TitluSectiune id="altele-titlu" titlu={t.altele.titlu} className="col-span-12 self-start lg:col-span-4" />
        <ul className="col-span-12 divide-y border-b lg:col-span-8 lg:border-t lg:border-t-ink">
          {ALTELE.map((id) => ({ id, ...t.altele.elemente[id] })).map((e) => (
            <li key={e.id} className="grid gap-x-8 py-4 sm:grid-cols-[12rem_1fr]">
              <h3 className="text-xl">{e.nume}</h3>
              <div>
                <p className="max-w-prose">{e.text}</p>
                <LegaturaSectiune href={rute[e.id].cale} className="text-sm">
                  {e.legatura}
                </LegaturaSectiune>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
