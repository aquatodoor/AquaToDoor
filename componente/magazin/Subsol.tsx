/**
 * Subsolul: o fâșie de apă din scena de sus, care se mișcă, apoi categoriile,
 * ofertele, informațiile, documentele, contactele și datele juridice. Ce nu e
 * completat în config/site.ts nu apare.
 */
import Image from "next/image";
import Link from "@/componente/magazin/Legatura";
import { PornitorScena } from "@/componente/3d/PornitorScena";
import { fotografii } from "@/componente/grafica/fotografii";
import { ButonAlegere } from "@/componente/legal/Consimtamant";
import { SelectorLimba } from "@/componente/magazin/SelectorLimba";
import { LegaturaAcasa } from "@/componente/magazin/Sigla";
import { Iconita } from "@/componente/ui/Iconita";
import { rute, type IdRuta } from "@/config/rute";
import { site } from "@/config/site";
import { getDictionar } from "@/dictionare";
import type { Dictionar } from "@/dictionare/ro";
import { listaCategorii } from "@/lib/date/in-limba";
import { oferteNavigatie } from "@/lib/date/in-limba";
import { contacte } from "@/lib/contacte";
import { cx } from "@/lib/cx";

const informatii = ["companii", "livrare", "despre", "intrebari", "blog", "contact"] as const satisfies readonly IdRuta[];
const documente = ["confidentialitate", "termeni", "cookies"] as const satisfies readonly IdRuta[];

const clasaLegatura = "inline-flex min-h-11 min-w-11 items-center py-1 leading-snug underline-offset-4 hover:text-primary hover:underline";

function Coloana({ titlu, legaturi }: { titlu: string; legaturi: { href: string; text: string }[] }) {
  return (
    <div className="min-w-0">
      <h2 className="mb-2 font-sans text-xs font-bold tracking-[0.14em] text-ink-slab uppercase">{titlu}</h2>
      <ul>
        {legaturi.map((l) => (
          <li key={l.href}>
            <Link href={l.href} data-nav className={`${clasaLegatura} wrap-anywhere aria-[current=page]:font-bold`}>
              {l.text}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function Subsol({ dict: primit }: { dict?: Dictionar }) {
  const dict = primit ?? (await getDictionar());
  const t = dict.subsol;
  const [categorii, oferte] = await Promise.all([listaCategorii(), oferteNavigatie()]);
  const { telefon, email, program, adresaPunctLucru, retele, juridic } = contacte();
  const ruta = (id: (typeof informatii)[number] | (typeof documente)[number]) => ({ href: rute[id].cale, text: dict.navigare[id] });
  const firma = [
    juridic.denumire,
    juridic.idno && t.idno.replace("{v}", juridic.idno),
    juridic.codTva && t.codTva.replace("{v}", juridic.codTva),
    juridic.adresa,
  ].filter(Boolean);

  return (
    <footer data-subsol className="mt-12 lg:mt-20">
      {/* apa din scena de sus: din fotografia panoramică se vede numai fâșia de jos, cu lumina
          pe fund; marginea din dreapta a ferestrei stă înaintea pietrei, la orice lățime.
          240rem e lățimea reală a imaginii: până acolo nu se mărește. */}
      <div aria-hidden className="relative h-28 overflow-hidden sm:h-36 lg:h-52">
        <Image
          src={fotografii.erouPanoramic}
          alt=""
          sizes="(width >= 90rem) 190vw, (width >= 24rem) 267vw, 64rem"
          className="absolute right-0 bottom-0 w-[max(190%,64rem,min(267%,240rem))] max-w-none translate-x-[41%]"
        />
        <PornitorScena peisaj="subsol" permiteForta={process.env.MEDIU !== "productie"} />
        <div className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-fundal to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-spuma to-transparent" />
      </div>

      <div className="bg-spuma">
        <div className="cadru grila gap-y-10 pt-6 pb-10 lg:pt-10 lg:pb-14">
          <div className="col-span-12 space-y-4 lg:col-span-4">
            <LegaturaAcasa dict={dict} className="[--sigla:2.5rem]" />
            <p className="max-w-xs">{t.text}</p>
            <address className="space-y-1 not-italic">
              {telefon && (
                <p>
                  <a href={telefon.href} className="inline-flex min-h-11 items-center gap-3 font-titlu text-2xl tabular-nums hover:text-primary">
                    <Iconita nume="telefon" className="size-5 text-primary" />
                    {telefon.text}
                  </a>
                </p>
              )}
              {email && (
                <p>
                  <a href={`mailto:${email}`} className={`${clasaLegatura} gap-3 wrap-anywhere`}>
                    <Iconita nume="email" className="size-5 text-primary" />
                    {email}
                  </a>
                </p>
              )}
              {program && (
                <p className="flex items-center gap-3 py-1">
                  <Iconita nume="ceas" className="size-5 text-primary" />
                  <span>{dict.antet.program.replace("{program}", () => program)}</span>
                </p>
              )}
              {adresaPunctLucru && (
                <p className="flex items-center gap-3 py-1">
                  <Iconita nume="loc" className="size-5 text-primary" />
                  <span>{adresaPunctLucru}</span>
                </p>
              )}
              {!telefon && !email && (
                <p>
                  <Link href={rute.contact.cale} className={`${clasaLegatura} gap-2 font-bold text-primary`}>
                    {t.scrie}
                    <Iconita nume="sageata" className="size-4" />
                  </Link>
                </p>
              )}
            </address>
            {retele.length > 0 && (
              /* de la patru în sus, pe coloanele înguste stau în grilă: niciuna singură pe un rând */
              <ul
                aria-label={t.retele}
                className={
                  retele.length < 4
                    ? "flex flex-wrap gap-x-5"
                    : cx("grid max-w-xs gap-x-4 sm:flex sm:max-w-none sm:flex-wrap sm:gap-x-5 lg:grid lg:max-w-xs", retele.length === 4 ? "grid-cols-2" : "grid-cols-3")
                }
              >
                {retele.map((r) => (
                  <li key={r.nume}>
                    <a href={r.href} rel="noopener" className={`${clasaLegatura} font-semibold`}>
                      {r.nume}
                    </a>
                  </li>
                ))}
              </ul>
            )}
            <SelectorLimba />
            <ButonAlegere text={dict.consimtamant.dinSubsol} className={`${clasaLegatura} text-sm underline`} />
          </div>

          <nav
            aria-label={dict.comun.meniuInformatii}
            className="col-span-12 grid grid-cols-2 gap-x-6 gap-y-8 text-sm sm:grid-cols-4 lg:col-span-8"
          >
            <Coloana
              titlu={t.produse}
              legaturi={[
                { href: rute.produse.cale, text: dict.antet.toateProdusele },
                ...categorii.map((c) => ({ href: `${rute.produse.cale}/${c.slug}`, text: c.nume })),
              ]}
            />
            <Coloana
              titlu={t.oferte}
              legaturi={[
                { href: rute.oferte.cale, text: t.toateOfertele },
                ...oferte.map((o) => ({ href: `${rute.oferte.cale}/${o.slug}`, text: o.nume })),
              ]}
            />
            <Coloana titlu={t.informatii} legaturi={informatii.map(ruta)} />
            <Coloana titlu={t.legal} legaturi={documente.map(ruta)} />
          </nav>
        </div>

        {/* aici se oprește pagina: bara de jos de pe telefon nu acoperă rândul (globals.css) */}
        <div data-subsol-sfarsit className="cadru">
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-t py-5 text-sm text-ink-slab">
            {firma.length > 0 && <p>{firma.join(" · ")}</p>}
            <p>{site.domeniu.principal}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
