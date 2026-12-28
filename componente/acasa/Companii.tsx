import Image from "next/image";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import { fotografii } from "@/componente/grafica/fotografii";
import { Buton } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";

export function Companii({ dict }: { dict: Dictionar }) {
  const t = dict.acasa.companii;
  return (
    <section aria-labelledby="companii-titlu" className="bg-suprafata py-12 lg:py-24">
      <div className="cadru grila items-center gap-y-8">
        <div className="col-span-12 overflow-hidden rounded-panou bg-spuma lg:col-span-7">
          <Image
            src={fotografii.ofertaBidoane}
            alt={dict.componente.fotografii.bidoane}
            sizes="(width >= 80rem) 43rem, (width >= 64rem) 55vw, 92vw"
            className="aspect-4/3 w-full object-cover object-[50%_60%]"
          />
        </div>
        <div className="col-span-12 lg:col-span-5 lg:pl-6">
          <TitluSectiune id="companii-titlu" titlu={t.titlu} text={t.text} />
          <ul className="mt-6 divide-y border-y">
            {t.puncte.map((punct) => (
              <li key={punct} className="flex items-center gap-3 py-3">
                <Iconita nume="bifa" className="size-4 text-primary" />
                <span className="min-w-0">{punct}</span>
              </li>
            ))}
          </ul>
          <Buton href={rute.companii.cale} varianta="secundar" marime="mare" iconitaDupa="sageata" className="mt-6 w-full sm:w-auto">
            {t.buton}
          </Buton>
        </div>
      </div>
    </section>
  );
}
