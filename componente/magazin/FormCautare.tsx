"use client";
import { useLimba } from "@/componente/magazin/Legatura";
import { Buton } from "@/componente/ui/Buton";
import { Camp } from "@/componente/ui/Camp";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { localizeaza } from "@/lib/seo/limbi";

/** Formular GET obișnuit: merge și fără JavaScript. */
export function FormCautare({ texte, valoare = "" }: { texte: Dictionar["cautare"]; valoare?: string }) {
  const limba = useLimba();
  return (
    <search>
      <form action={localizeaza(rute.cautare.cale, limba)} method="get" className="flex flex-col gap-3 sm:flex-row sm:items-start">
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
