import { LegaturaSectiune, TitluSectiune } from "@/componente/acasa/Titlu";
import { ListaOferte } from "@/componente/magazin/Vitrina";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import type { OfertaPublica } from "@/lib/date/oferte";

export function OferteCurente({ oferte, dict }: { oferte: OfertaPublica[]; dict: Dictionar }) {
  const t = dict.acasa.oferte;
  return (
    <section aria-labelledby="oferte-titlu" className="cadru pt-12 lg:pt-24">
      <TitluSectiune id="oferte-titlu" titlu={t.titlu} />
      <div className="mt-8">
        <ListaOferte oferte={oferte} dict={dict} faraTitlu />
      </div>
      {oferte.some((o) => o.esteTest) && <p className="mt-2 text-xs text-avertizare">{dict.comun.ofertaDeTest}</p>}
      <LegaturaSectiune href={rute.oferte.cale} className="mt-3">
        {t.toate}
      </LegaturaSectiune>
    </section>
  );
}
