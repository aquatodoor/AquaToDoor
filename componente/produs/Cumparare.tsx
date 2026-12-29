"use client";

/**
 * Prețul, treptele de reducere, cantitatea și butoanele de cumpărare, plus bara
 * fixă de pe telefon. Toate sumele vin gata socotite de pe server: aici doar se
 * alege cantitatea.
 */
import Link from "@/componente/magazin/Legatura";
import { useEffect, useState } from "react";
import { useAdaugaCuMesaj, type TexteConfirmare } from "@/componente/magazin/ButonCos";
import { ComandaClick, type TexteCerere } from "@/componente/produs/ComandaClick";
import type { TexteAdauga } from "@/componente/magazin/AdaugaInCos";
import { Buton } from "@/componente/ui/Buton";
import { Epuizat } from "@/componente/ui/Etichete";
import { Iconita } from "@/componente/ui/Iconita";
import { SelectorCantitate } from "@/componente/ui/SelectorCantitate";
import { comert, trimite as raporteaza } from "@/lib/analiza/client";
import { useAcord } from "@/lib/consimtamant";
import { cx } from "@/lib/cx";
import { formatLei, pretPeLitru } from "@/lib/preturi/format";
import type { Treapta } from "@/lib/preturi/produs";

export type TexteCumparare = {
  moneda: string;
  peBucata: string;
  peLitru: string;
  /** „lei/L”, pentru bara îngustă. */
  peLitruScurt: string;
  faraOferta: string;
  oferta: string;
  trepte: string;
  treapta: string;
  treaptaUna: string;
  total: string;
  /** La ce nu e apă. */
  totalFaraLitri: string;
  garantie: string;
  faraLivrare: string;
  bara: string;
  inStoc: string;
  alteProduse: string;
};

type Stare = "liber" | "lucru" | "adaugat" | "eroare";

export function Cumparare({
  slug,
  nume,
  inStoc,
  volumMl,
  unitati,
  pretLista,
  totaluri,
  trepte,
  oferte,
  garantie,
  alteProduse,
  texte,
  adauga: textAdauga,
  confirmare,
  cerere,
}: {
  slug: string;
  nume: string;
  inStoc: boolean;
  volumMl: number;
  unitati: number;
  /** Fără reducere, în bani. */
  pretLista: number;
  totaluri: number[];
  trepte: Treapta[];
  oferte: { nume: string; href: string }[];
  garantie: number;
  /** Unde trimite bara de jos la un produs epuizat. */
  alteProduse: string;
  texte: TexteCumparare;
  adauga: TexteAdauga;
  confirmare: TexteConfirmare;
  cerere: TexteCerere;
}) {
  const [cantitate, setCantitate] = useState(1);
  const [stare, setStare] = useState<Stare>("liber");
  const adaugaCuMesaj = useAdaugaCuMesaj(confirmare);

  const lei = (bani: number) => `${formatLei(bani)} ${texte.moneda}`;
  const pret = totaluri[0];
  const total = totaluri[cantitate - 1];
  const aleasa = trepte.findLastIndex((t) => cantitate >= t.deLa);

  // și când acordul vine după ce pagina e deja deschisă
  const acord = useAcord("analiza");
  useEffect(() => {
    if (acord) raporteaza("view_item", comert(pret, [{ slug, nume, cantitate: 1, total: pret }]));
  }, [acord, slug, nume, pret]);

  function alege(n: number) {
    setCantitate(n);
    setStare("liber");
  }

  async function trimite() {
    setStare("lucru");
    try {
      await adaugaCuMesaj(slug, nume, cantitate);
      setStare("adaugat");
    } catch {
      setStare("eroare");
    }
  }

  const buton = (className: string) => (
    <Buton
      varianta="cumpara"
      marime="mare"
      className={className}
      incarca={stare === "lucru"}
      textIncarcare={textAdauga.seAdauga}
      iconita={stare === "adaugat" ? "bifa" : "cos"}
      onClick={trimite}
    >
      {stare === "adaugat" ? textAdauga.adaugat : textAdauga.adauga}
    </Buton>
  );

  const eroare = stare === "eroare" && (
    <p role="alert" className="flex items-center gap-2 text-sm font-bold text-eroare">
      <Iconita nume="atentie" className="size-4" />
      {textAdauga.eroare}
    </p>
  );

  return (
    <div className="space-y-5">
      {/* prețul unei bucăți și al litrului, cele două cifre cu care se compară */}
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3 border-y border-t-ink py-4">
        {/* fără linie sau indentare: la lățimi mici prețul pe litru și cel tăiat trec pe rândul următor */}
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="w-full text-sm text-ink-slab">{texte.peBucata}</span>
          <span data-pret className="font-titlu text-5xl leading-none whitespace-nowrap tabular-nums">
            {formatLei(pret)} <span className="text-xl">{texte.moneda}</span>
          </span>
          {pret < pretLista && (
            <s className="whitespace-nowrap text-ink-slab tabular-nums">
              <span className="sr-only">{texte.faraOferta} </span>
              {lei(pretLista)}
            </s>
          )}
        </p>
        {volumMl > 0 && (
          <p>
            <span className="block text-sm text-ink-slab">{texte.peLitru}</span>
            <span className="font-titlu text-2xl whitespace-nowrap tabular-nums">{lei(pretPeLitru(pret, volumMl, unitati))}</span>
          </p>
        )}
      </div>

      {oferte.length > 0 && (
        <ul className="space-y-1">
          {oferte.map((o) => (
            <li key={o.href}>
              <Link href={o.href} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-succes underline underline-offset-4">
                <Iconita nume="eticheta" className="size-4" />
                {texte.oferta.replace("{nume}", () => o.nume)}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {inStoc ? (
        <>
          {trepte.length > 1 && (
            <fieldset>
              <legend className="mb-3 text-sm font-bold">{texte.trepte}</legend>
              {/* trepte de piatră: cu cât urci, cu atât scade prețul bucății */}
              <div className="grid auto-cols-fr grid-flow-col items-end gap-1 border-b border-ink">
                {trepte.map((t, i) => (
                  <button
                    key={t.deLa}
                    type="button"
                    aria-pressed={i === aleasa}
                    onClick={() => alege(t.deLa)}
                    style={{ minHeight: `${3.75 + i * 0.9}rem` }}
                    className={cx(
                      "flex min-w-0 flex-col justify-start rounded-t-camp border-t-4 px-2 pt-2 pb-2 text-left transition-colors",
                      i === aleasa ? "border-primary bg-apa-lumina" : "border-piatra-umbra bg-piatra-pal hover:bg-piatra",
                    )}
                  >
                    <span className="text-sm">{t.deLa === 1 ? texte.treaptaUna : texte.treapta.replace("{n}", String(t.deLa))}</span>
                    <span className="font-titlu text-lg leading-tight whitespace-nowrap tabular-nums">{lei(t.unitar)}</span>
                    <span className="text-xs">{texte.peBucata}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="space-y-3">
            <p data-stoc className="flex items-center gap-2 text-sm font-bold text-succes">
              <Iconita nume="bifa" className="size-4" />
              {texte.inStoc}
            </p>
            <div className="flex flex-wrap items-stretch gap-3">
              <SelectorCantitate
                texte={textAdauga.cantitate}
                valoare={cantitate}
                dezactivat={stare === "lucru"}
                laSchimbare={alege}
                className="min-h-14 justify-between max-[24rem]:w-full"
              />
              {buton("min-w-48 flex-1")}
            </div>
            <p aria-live="polite" className="text-sm text-ink-slab">
              <span className="font-bold text-ink">
                {(volumMl > 0 ? texte.total : texte.totalFaraLitri)
                  .replace("{n}", String(cantitate))
                  .replace("{litri}", String((volumMl * unitati * cantitate) / 1000).replace(".", ","))}
                : <span data-total>{lei(total)}</span>
              </span>
              {garantie > 0 && `, ${texte.garantie.replace("{suma}", formatLei(garantie * cantitate))}`}. {texte.faraLivrare}
            </p>
            {eroare}
          </div>

          <ComandaClick slug={slug} cantitate={cantitate} texte={cerere} />
        </>
      ) : (
        <Epuizat text={textAdauga.epuizat} />
      )}

      {/* pe telefon și tabletă butonul rămâne jos, deasupra barei de navigare */}
      <section
        aria-label={texte.bara}
        data-bara-cumparare
        className="fixed inset-x-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-20 border-t bg-suprafata py-2 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] shadow-medie scund:bottom-[calc(2.75rem+1px+env(safe-area-inset-bottom))] scund:py-1 lg:hidden"
      >
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <p className="min-w-0 flex-1 leading-tight">
            <span className="block font-titlu text-2xl whitespace-nowrap tabular-nums scund:text-lg">{lei(inStoc ? total : pret)}</span>
            <span className="block truncate text-xs text-ink-slab">
              {cantitate > 1 ? `${cantitate} × ${formatLei(Math.round(total / cantitate))} ${texte.moneda}` : texte.peBucata}
              {volumMl > 0 && ` · ${formatLei(pretPeLitru(total, volumMl, unitati * cantitate))} ${texte.peLitruScurt}`}
            </span>
          </p>
          {inStoc ? (
            buton("shrink-0 px-4! whitespace-nowrap scund:min-h-11!")
          ) : (
            <Buton href={alteProduse} varianta="secundar" className="shrink-0">
              {texte.alteProduse}
            </Buton>
          )}
        </div>
        {eroare}
      </section>
    </div>
  );
}
