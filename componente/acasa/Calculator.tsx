"use client";

/**
 * Calculatorul de consum. Ipoteza (litri de persoană pe zi) e la vedere și se
 * poate schimba. Rezultatul se arată cu atâtea fotografii câte bucăți ies.
 */
import Image from "next/image";
import { useState } from "react";
import { useAdaugaCuMesaj, type TexteConfirmare } from "@/componente/magazin/ButonCos";
import { BaraLivrare, type TexteBaraLivrare } from "@/componente/magazin/BaraLivrare";
import { Buton } from "@/componente/ui/Buton";
import { SelectorCantitate, type TexteCantitate } from "@/componente/ui/SelectorCantitate";
import { MAXIM_BUCATI } from "@/lib/cos/reguli";
import { formatLei } from "@/lib/preturi/format";

export type ProdusCalculator = {
  slug: string;
  nume: string;
  /** Litrii dintr-o bucată de vânzare. */
  litri: number;
  pret: number;
  imagine: { src: string; alt: string } | null;
  esteTest: boolean;
};

export type TexteCalculator = {
  persoane: string;
  persoaneCantitate: TexteCantitate;
  perioada: string;
  perioade: { sapte: string; paisprezece: string };
  consum: string;
  produs: string;
  necesar: string;
  litri: string;
  total: string;
  adauga: string;
  seAdauga: string;
  adaugat: string;
  eroare: string;
  ipoteza: string;
  sursa: string;
  reduceri: string;
  moneda: string;
  deTest: string;
};

const zecimal = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

/** Butoane radio arătate ca segmente; tastatura și cititoarele le văd ca radio. */
function Alegere<V extends string | number>({
  nume,
  legenda,
  optiuni,
  valoare,
  laAlegere,
}: {
  nume: string;
  legenda: string;
  optiuni: { valoare: V; text: string }[];
  valoare: V;
  laAlegere: (v: V) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold">{legenda}</legend>
      <div className="flex flex-wrap gap-2">
        {optiuni.map((o) => (
          <label
            key={o.valoare}
            className="inline-flex min-h-11 min-w-16 cursor-pointer items-center justify-center rounded-control border border-linie-camp bg-suprafata px-4 text-center text-sm font-bold hover:bg-spuma has-checked:border-ink has-checked:bg-ink has-checked:text-suprafata has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input type="radio" name={nume} className="sr-only" checked={o.valoare === valoare} onChange={() => laAlegere(o.valoare)} />
            {o.text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Calculator({
  produse,
  ipoteza,
  prag,
  texte,
  textePrag,
  confirmare,
}: {
  /** Primul este cel recomandat: cel mai mic preț pe litru. */
  produse: ProdusCalculator[];
  /** Din panou, cu sursă; fără ea, 1,5 L ca punct de plecare. */
  ipoteza: { litri: number; sursa: string } | null;
  prag: number | null;
  texte: TexteCalculator;
  textePrag: TexteBaraLivrare;
  confirmare: TexteConfirmare;
}) {
  const implicit = ipoteza?.litri ?? 1.5;
  const [persoane, setPersoane] = useState(2);
  const [zile, setZile] = useState(7);
  const [peZi, setPeZi] = useState(implicit);
  const [slug, setSlug] = useState(produse[0].slug);
  const [stare, setStare] = useState<"liber" | "lucru" | "adaugat" | "eroare">("liber");
  const adauga = useAdaugaCuMesaj(confirmare);

  const produs = produse.find((p) => p.slug === slug) ?? produse[0];
  const litri = persoane * peZi * zile;
  // o zecime în plus din rotunjirea în virgulă mobilă nu cere încă un bidon
  const numar = Math.min(MAXIM_BUCATI, Math.max(1, Math.ceil(litri / produs.litri - 1e-9)));
  const suma = numar * produs.pret;
  const vazute = Math.min(numar, 8);

  const schimba =
    <T,>(pune: (v: T) => void) =>
    (v: T) => {
      pune(v);
      setStare("liber");
    };

  async function trimite() {
    setStare("lucru");
    try {
      await adauga(produs.slug, produs.nume, numar);
      setStare("adaugat");
    } catch {
      setStare("eroare");
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
      <div className="space-y-6">
        <div>
          <p className="mb-2 text-sm font-bold">{texte.persoane}</p>
          <SelectorCantitate texte={texte.persoaneCantitate} valoare={persoane} laSchimbare={schimba(setPersoane)} />
        </div>
        <Alegere
          nume="calc-perioada"
          legenda={texte.perioada}
          valoare={zile}
          laAlegere={schimba(setZile)}
          optiuni={[
            { valoare: 7, text: texte.perioade.sapte },
            { valoare: 14, text: texte.perioade.paisprezece },
          ]}
        />
        <Alegere
          nume="calc-consum"
          legenda={texte.consum}
          valoare={peZi}
          laAlegere={schimba(setPeZi)}
          optiuni={[...new Set([1, 1.5, 2, implicit])].sort((a, b) => a - b).map((v) => ({ valoare: v, text: `${zecimal(v)} ${texte.litri}` }))}
        />
        {produse.length > 1 && (
          <Alegere
            nume="calc-produs"
            legenda={texte.produs}
            valoare={produs.slug}
            laAlegere={schimba(setSlug)}
            optiuni={produse.map((p) => ({ valoare: p.slug, text: p.nume }))}
          />
        )}
        <p className="max-w-md text-sm text-ink-slab">
          {texte.ipoteza.replace("{litri}", zecimal(peZi))}
          {ipoteza && ` ${texte.sursa.replace("{sursa}", () => ipoteza.sursa)}`}
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-6 rounded-panou bg-suprafata p-5 sm:p-8">
        <div aria-live="polite" aria-atomic="true">
          <p className="text-sm text-ink-slab">{texte.necesar}</p>
          <p className="font-titlu text-6xl tabular-nums">
            {zecimal(litri)} <span className="text-3xl">{texte.litri}</span>
          </p>
          <p className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 border-t border-ink pt-4">
            <span className="min-w-0 text-lg font-bold">
              {numar} × {produs.nume}
            </span>
            <span className="font-titlu text-3xl whitespace-nowrap tabular-nums">
              {formatLei(suma)} <span className="text-lg">{texte.moneda}</span>
            </span>
          </p>
          <p className="text-sm text-ink-slab">{texte.total.replace("{litri}", zecimal(numar * produs.litri))}</p>
        </div>

        {produs.imagine && (
          <div aria-hidden className="flex items-end">
            {Array.from({ length: vazute }, (_, i) => (
              <div key={i} className="max-w-24 min-w-0 flex-1 animate-apare overflow-hidden rounded-camp border border-suprafata bg-spuma not-first:-ml-2">
                <Image src={produs.imagine!.src} alt="" width={160} height={200} sizes="6rem" className="aspect-4/5 w-full object-cover" />
              </div>
            ))}
            {numar > vazute && <p className="ml-3 shrink-0 self-center font-titlu text-2xl tabular-nums">+{numar - vazute}</p>}
          </div>
        )}

        {prag !== null && <BaraLivrare subtotal={suma} prag={prag} texte={textePrag} />}

        <div className="mt-auto space-y-2">
          <Buton
            varianta="cumpara"
            marime="mare"
            className="w-full"
            iconita={stare === "adaugat" ? "bifa" : "cos"}
            incarca={stare === "lucru"}
            textIncarcare={texte.seAdauga}
            onClick={trimite}
          >
            {stare === "adaugat" ? texte.adaugat : texte.adauga.replace("{numar}", String(numar))}
          </Buton>
          {stare === "eroare" && (
            <p role="alert" className="text-sm font-bold text-eroare">
              {texte.eroare}
            </p>
          )}
          <p className="text-sm text-ink-slab">{texte.reduceri}</p>
          {produs.esteTest && <p className="text-xs text-avertizare">{texte.deTest}</p>}
        </div>
      </div>
    </div>
  );
}
