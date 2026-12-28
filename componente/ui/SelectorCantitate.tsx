"use client";

import { useState } from "react";
import { Iconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";

export type TexteCantitate = {
  eticheta: string;
  scade: string;
  creste: string;
};

/**
 * Butoane de 44 px și un câmp în care se poate scrie. Valoarea este ținută între
 * `minim` și `maxim`. Controlat (`valoare`) sau necontrolat (`implicit`).
 *
 * La limită butonul primește `aria-disabled`, nu `disabled`: altfel focusul de pe
 * el s-ar pierde pe `body`.
 */
export function SelectorCantitate({
  texte,
  valoare,
  implicit = 1,
  minim = 1,
  maxim = 99,
  dezactivat = false,
  laSchimbare,
  className,
}: {
  texte: TexteCantitate;
  valoare?: number;
  implicit?: number;
  minim?: number;
  maxim?: number;
  dezactivat?: boolean;
  laSchimbare?: (cantitate: number) => void;
  className?: string;
}) {
  const [interna, setInterna] = useState(implicit);
  /** Ce scrie utilizatorul, până iese din câmp. */
  const [ciorna, setCiorna] = useState<string | null>(null);
  const curenta = valoare ?? interna;

  const alege = (cantitate: number) => {
    const limitata = Math.min(maxim, Math.max(minim, Math.round(cantitate)));
    setCiorna(null);
    setInterna(limitata);
    if (limitata !== curenta) laSchimbare?.(limitata);
  };

  // se estompează numai pictograma, ca inelul de focus să rămână întreg
  const buton =
    "grid size-11 place-items-center rounded-control text-ink transition-transform hover:bg-spuma active:scale-90 active:bg-apa-lumina disabled:cursor-not-allowed disabled:bg-suprafata disabled:text-ink-dezactivat disabled:active:scale-100 disabled:[&>svg]:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:bg-suprafata aria-disabled:text-ink-dezactivat aria-disabled:active:scale-100 aria-disabled:[&>svg]:opacity-50";

  return (
    <div
      role="group"
      aria-label={texte.eticheta}
      className={cx(
        "inline-flex items-center rounded-control border bg-suprafata",
        dezactivat ? "border-linie" : "border-linie-camp",
        className,
      )}
    >
      <button
        type="button"
        aria-label={texte.scade}
        disabled={dezactivat}
        aria-disabled={curenta <= minim || undefined}
        onClick={() => alege(curenta - 1)}
        className={buton}
      >
        <Iconita nume="minus" />
      </button>
      <input
        inputMode="numeric"
        aria-label={texte.eticheta}
        disabled={dezactivat}
        value={ciorna ?? String(curenta)}
        onChange={(e) => setCiorna(e.target.value.replace(/\D/g, "").slice(0, 3))}
        onBlur={() => ciorna !== null && alege(ciorna === "" ? curenta : Number(ciorna))}
        onKeyDown={(e) => {
          if (e.key === "Enter" && ciorna !== null) alege(ciorna === "" ? curenta : Number(ciorna));
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            alege(curenta + (e.key === "ArrowUp" ? 1 : -1));
          }
        }}
        className="h-11 w-11 grow bg-suprafata text-center font-titlu text-lg tabular-nums disabled:text-ink-dezactivat"
      />
      <button
        type="button"
        aria-label={texte.creste}
        disabled={dezactivat}
        aria-disabled={curenta >= maxim || undefined}
        onClick={() => alege(curenta + 1)}
        className={buton}
      >
        <Iconita nume="plus" />
      </button>
    </div>
  );
}
