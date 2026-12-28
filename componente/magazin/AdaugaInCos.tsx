"use client";

import { useState } from "react";
import { Buton } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";
import { Epuizat } from "@/componente/ui/Etichete";
import { SelectorCantitate, type TexteCantitate } from "@/componente/ui/SelectorCantitate";
import { cx } from "@/lib/cx";

export type TexteAdauga = {
  cantitate: TexteCantitate;
  adauga: string;
  seAdauga: string;
  adaugat: string;
  epuizat: string;
  eroare: string;
};

/** Cantitatea și butonul de cumpărare, cu stările lui: lucru, reușită, eroare. */
export function AdaugaInCos({
  texte,
  inStoc,
  adauga,
  maxim,
  className,
}: {
  texte: TexteAdauga;
  inStoc: boolean;
  /** Aruncă o eroare când adăugarea nu reușește. */
  adauga: (cantitate: number) => Promise<void>;
  maxim?: number;
  className?: string;
}) {
  const [cantitate, setCantitate] = useState(1);
  const [stare, setStare] = useState<"liber" | "lucru" | "adaugat" | "eroare">("liber");

  async function trimite() {
    setStare("lucru");
    try {
      await adauga(cantitate);
      setStare("adaugat");
    } catch {
      setStare("eroare");
    }
  }

  if (!inStoc) return <Epuizat text={texte.epuizat} />;

  return (
    <div className={cx("@container space-y-2", className)}>
      {/* în spațiu îngust, cantitatea și butonul stau unul sub altul, pe toată lățimea */}
      <div className="flex flex-col gap-2 @min-[16rem]:flex-row">
        <SelectorCantitate
          texte={texte.cantitate}
          valoare={cantitate}
          maxim={maxim}
          dezactivat={stare === "lucru"}
          className="justify-between @min-[16rem]:justify-start"
          laSchimbare={(n) => {
            setCantitate(n);
            setStare("liber");
          }}
        />
        <Buton
          varianta="cumpara"
          className="px-3! whitespace-nowrap @min-[16rem]:flex-1"
          incarca={stare === "lucru"}
          textIncarcare={texte.seAdauga}
          iconita={stare === "adaugat" ? "bifa" : "cos"}
          onClick={trimite}
        >
          {stare === "adaugat" ? texte.adaugat : texte.adauga}
        </Buton>
      </div>
      {stare === "eroare" && (
        <p role="alert" className="flex items-center gap-2 text-sm font-bold text-eroare">
          <Iconita nume="atentie" className="size-4" />
          {texte.eroare}
        </p>
      )}
    </div>
  );
}
