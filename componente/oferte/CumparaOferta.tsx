"use client";

/** Pune în coș, dintr-o apăsare, tot ce cere oferta. Suma o socotește serverul. */
import { useState } from "react";
import { Buton, type ProprietatiButon } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";
import { useToast } from "@/componente/ui/Toast";
import { adaugaLinii } from "@/lib/cos/depozit";
import type { LinieCerere } from "@/lib/cos/reguli";
import { formatLei } from "@/lib/preturi/format";

export type TexteCumparaOferta = {
  seAdauga: string;
  adaugat: string;
  eroare: string;
  confirmareTitlu: string;
  /** Conține `{nume}` și `{suma}`. */
  confirmareText: string;
  /** Când stocul nu ajunge pentru toată oferta. */
  limitatTitlu: string;
  limitatText: string;
};

export function CumparaOferta({
  linii,
  nume,
  eticheta,
  texte,
  marime = "mare",
  varianta = "cumpara",
  className,
}: {
  linii: LinieCerere[];
  /** Ce anunță mesajul de confirmare. */
  nume: string;
  eticheta: string;
  texte: TexteCumparaOferta;
  marime?: ProprietatiButon["marime"];
  varianta?: ProprietatiButon["varianta"];
  className?: string;
}) {
  const [stare, setStare] = useState<"liber" | "lucru" | "adaugat" | "eroare">("liber");
  const arata = useToast();

  async function trimite() {
    setStare("lucru");
    try {
      const { total, limitat } = await adaugaLinii(linii);
      setStare("adaugat");
      arata({
        ton: limitat ? "info" : "succes",
        titlu: limitat ? texte.limitatTitlu : texte.confirmareTitlu,
        text: (limitat ? texte.limitatText : texte.confirmareText).replace("{nume}", () => nume).replace("{suma}", formatLei(total)),
      });
    } catch {
      setStare("eroare");
    }
  }

  return (
    <div className={className}>
      <Buton
        varianta={varianta}
        marime={marime}
        className="w-full"
        incarca={stare === "lucru"}
        textIncarcare={texte.seAdauga}
        iconita={stare === "adaugat" ? "bifa" : "cos"}
        onClick={trimite}
      >
        {stare === "adaugat" ? texte.adaugat : eticheta}
      </Buton>
      {stare === "eroare" && (
        <p role="alert" className="mt-2 flex items-center gap-2 text-sm font-bold text-eroare">
          <Iconita nume="atentie" className="size-4" />
          {texte.eroare}
        </p>
      )}
    </div>
  );
}
