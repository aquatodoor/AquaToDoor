"use client";

/** `AdaugaInCos` legat de coșul din browser, cu mesajul de confirmare. */
import { AdaugaInCos, type TexteAdauga } from "@/componente/magazin/AdaugaInCos";
import { useToast } from "@/componente/ui/Toast";
import { adaugaInCos } from "@/lib/cos/depozit";
import { formatLei } from "@/lib/preturi/format";

export type TexteConfirmare = {
  titlu: string;
  /** Conține `{numar}`, `{nume}` și `{suma}`. */
  text: string;
  /** Când stocul nu ajunge; `{numar}` e câte sunt acum în coș. */
  limitatTitlu: string;
  limitatText: string;
};

/** Adaugă și anunță; folosit și de calculatorul de consum. */
export function useAdaugaCuMesaj(confirmare: TexteConfirmare) {
  const arata = useToast();
  return async (slug: string, nume: string, cantitate: number) => {
    const { total, limitat, inCos } = await adaugaInCos(slug, cantitate);
    arata({
      ton: limitat ? "info" : "succes",
      titlu: limitat ? confirmare.limitatTitlu : confirmare.titlu,
      text: (limitat ? confirmare.limitatText : confirmare.text)
        .replace("{numar}", String(limitat ? inCos : cantitate))
        .replace("{nume}", () => nume)
        .replace("{suma}", formatLei(total)),
    });
  };
}

export function ButonCos({
  slug,
  nume,
  texte,
  confirmare,
  className,
}: {
  slug: string;
  nume: string;
  texte: TexteAdauga;
  confirmare: TexteConfirmare;
  className?: string;
}) {
  const adauga = useAdaugaCuMesaj(confirmare);
  return <AdaugaInCos texte={texte} inStoc adauga={(cantitate) => adauga(slug, nume, cantitate)} className={className} />;
}
