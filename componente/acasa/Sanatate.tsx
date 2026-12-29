/**
 * De ce contează apa: mențiunile de sănătate autorizate pentru apă, cu sursa lor.
 * Alte afirmații despre sănătate nu se scriu aici (PROMPT.md, „Adevăr”).
 */
import Image from "next/image";
import { LegaturaSectiune } from "@/componente/acasa/Titlu";
import { fotografii } from "@/componente/grafica/fotografii";
import type { Dictionar } from "@/dictionare/ro";

export function Sanatate({ dict, href }: { dict: Dictionar; /** Unde se socotește cantitatea; fără calculator, legătura lipsește. */ href?: string }) {
  const t = dict.acasa.sanatate;
  return (
    <section aria-labelledby="sanatate-titlu" className="cadru pt-12 lg:pt-24">
      <div className="overflow-hidden rounded-panou bg-spuma lg:grid lg:grid-cols-2">
        <Image
          src={fotografii.sanatate}
          alt={dict.componente.fotografii.sanatate}
          sizes="(width >= 80rem) 37rem, (width >= 64rem) 50vw, 92vw"
          className="aspect-5/4 size-full object-cover lg:aspect-auto"
        />
        <div className="p-6 md:p-12">
          <h2 id="sanatate-titlu" className="text-3xl text-balance">
            {t.titlu}
          </h2>
          <p className="mt-3 max-w-md text-lg text-pretty">{t.text}</p>
          <ul className="mt-6 divide-y border-y">
            {t.puncte.map((punct) => (
              <li key={punct.titlu} className="py-4">
                <h3 className="text-xl">{punct.titlu}</h3>
                <p className="mt-1 text-ink-slab">{punct.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ink-slab">{t.sursa}</p>
          {href && (
            <LegaturaSectiune href={href} className="mt-2">
              {t.buton}
            </LegaturaSectiune>
          )}
        </div>
      </div>
    </section>
  );
}
