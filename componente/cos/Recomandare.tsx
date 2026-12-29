"use client";

/** Un singur produs propus lângă coș. */
import Link from "@/componente/magazin/Legatura";
import { useState } from "react";
import { ImagineProdus } from "@/componente/cos/folosesteCos";
import { Buton } from "@/componente/ui/Buton";
import { adaugaInCos } from "@/lib/cos/depozit";
import type { CosSocotit } from "@/lib/date/cos";
import { formatLei, formatMarime } from "@/lib/preturi/format";

export function Recomandare({
  produs,
  texte,
}: {
  produs: NonNullable<CosSocotit["recomandare"]>;
  texte: { adauga: string; seAdauga: string; eroare: string; moneda: string; litru: string; bucati: string; fotografie: string };
}) {
  const [stare, setStare] = useState<"liber" | "lucru" | "eroare">("liber");

  async function adauga() {
    setStare("lucru");
    try {
      await adaugaInCos(produs.slug, 1);
      setStare("liber");
    } catch {
      setStare("eroare");
    }
  }

  return (
    <div data-recomandare className="flex flex-wrap items-center gap-3">
      <div className="h-20 w-16 shrink-0 overflow-hidden rounded-camp bg-spuma [&>img]:size-full [&>img]:object-cover">
        <ImagineProdus imagine={produs.imagine} nume={texte.fotografie.replace("{nume}", () => produs.nume)} />
      </div>
      <div className="min-w-32 flex-1">
        <p className="font-titlu leading-snug">
          <Link href={`/produs/${produs.slug}`} className="underline-offset-4 hover:underline">
            {produs.nume}
          </Link>
        </p>
        <p className="text-sm">
          {(produs.volumMl > 0 || produs.unitati > 1) && `${formatMarime(produs.volumMl, produs.unitati, texte)} · `}
          <span className="font-bold whitespace-nowrap tabular-nums">
            {formatLei(produs.pret)} {texte.moneda}
          </span>
        </p>
      </div>
      <Buton
        varianta="secundar"
        marime="mic"
        iconita="plus"
        incarca={stare === "lucru"}
        textIncarcare={texte.seAdauga}
        onClick={adauga}
        aria-label={`${texte.adauga}: ${produs.nume}`}
      >
        {texte.adauga}
      </Buton>
      {stare === "eroare" && (
        <p role="alert" className="w-full text-sm font-bold text-eroare">
          {texte.eroare}
        </p>
      )}
    </div>
  );
}
