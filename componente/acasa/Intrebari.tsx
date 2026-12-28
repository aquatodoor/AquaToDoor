import { LegaturaSectiune, TitluSectiune } from "@/componente/acasa/Titlu";
import { Acordeon } from "@/componente/ui/Acordeon";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";

export function Intrebari({ intrebari, dict }: { intrebari: { intrebare: string; raspuns: string }[]; dict: Dictionar }) {
  const t = dict.acasa.intrebari;
  return (
    <section aria-labelledby="intrebari-titlu" className="cadru grila gap-y-6 pt-12 lg:pt-24">
      <div className="col-span-12 lg:col-span-4">
        <TitluSectiune id="intrebari-titlu" titlu={t.titlu} />
        <LegaturaSectiune href={rute.intrebari.cale} className="mt-3">
          {t.toate}
        </LegaturaSectiune>
      </div>
      <div className="col-span-12 lg:col-span-8">
        <Acordeon grup="intrebari-acasa" elemente={intrebari.map((i) => ({ titlu: i.intrebare, continut: <p>{i.raspuns}</p> }))} />
      </div>
    </section>
  );
}
