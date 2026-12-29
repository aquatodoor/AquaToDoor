/**
 * Pagina 404: un pahar gol pe apă liniștită, apoi drumurile mai departe
 * (căutare și categorii).
 */
import Image from "next/image";
import Link from "@/componente/magazin/Legatura";
import { fotografii } from "@/componente/grafica/fotografii";
import { FormCautare } from "@/componente/magazin/FormCautare";
import { ListaCategorii } from "@/componente/magazin/ListaCategorii";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";

export function PaginaNegasita({ dict }: { dict: Dictionar }) {
  const t = dict.negasit;
  const legaturi = [
    { href: rute.acasa.cale, text: t.inapoi },
    { href: rute.produse.cale, text: t.produse },
    { href: rute.contact.cale, text: t.contact },
  ];
  return (
    <div className="space-y-12 lg:space-y-20">
      <div className="grid items-center gap-8 md:grid-cols-12">
        <div className="space-y-8 md:col-span-7">
          <div className="space-y-4">
            <p className="text-sm font-bold tracking-[0.14em] text-primary uppercase">{t.cod}</p>
            <h1 className="text-4xl text-balance sm:text-5xl">{t.titlu}</h1>
            <p className="max-w-prose text-lg text-ink-slab">{t.text}</p>
          </div>
          <FormCautare texte={dict.cautare} />
          <nav aria-label={t.continua}>
            <ul className="flex flex-wrap gap-x-6">
              {legaturi.map((legatura) => (
                <li key={legatura.href}>
                  <Link
                    href={legatura.href}
                    className="inline-flex min-h-11 items-center font-bold text-primary underline decoration-2 underline-offset-8 hover:text-primary-hover"
                  >
                    {legatura.text}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="hidden overflow-hidden rounded-panou md:col-span-5 md:block lg:col-start-8">
          <Image src={fotografii.paharGol} alt="" sizes="(width >= 64rem) 30rem, 40vw" className="w-full" />
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl">{dict.sectiuni.categorii}</h2>
        <ListaCategorii dict={dict} peRand />
      </section>
    </div>
  );
}
