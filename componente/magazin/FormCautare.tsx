import { Buton } from "@/componente/ui/Buton";
import { Camp } from "@/componente/ui/Camp";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";

/** Formular GET obișnuit: merge și fără JavaScript. */
export function FormCautare({ texte, valoare = "" }: { texte: Dictionar["cautare"]; valoare?: string }) {
  return (
    <search>
      <form action={rute.cautare.cale} method="get" className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <Camp
            eticheta={texte.eticheta}
            ajutor={texte.ajutor}
            name="q"
            type="search"
            defaultValue={valoare}
            maxLength={80}
            autoComplete="off"
          />
        </div>
        {/* aliniat cu câmpul, sub rândul etichetei */}
        <Buton type="submit" iconita="cautare" className="sm:mt-7">
          {texte.buton}
        </Buton>
      </form>
    </search>
  );
}
