"use client";

/**
 * Bara de filtre și sortare și grila de sub ea. Filtrarea o face CSS-ul din
 * lib/catalog.ts, deci merge și fără JavaScript; cu JavaScript se mută și
 * elementele, ca tastatura să le parcurgă în ordinea văzută, și se numără.
 */
import { useCallback, useId, useState } from "react";
import { Buton } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";
import { StareGoala } from "@/componente/ui/Stari";
import {
  faraFiltre,
  locuri,
  reguliCss,
  sortari,
  valoare,
  valoriFiltre,
  vizibil,
  type Alegere,
  type Filtru,
  type ProdusFiltrabil,
  type Sortare,
} from "@/lib/catalog";
import { cx } from "@/lib/cx";
import { formatLitri } from "@/lib/preturi/format";
import type { Dictionar } from "@/dictionare/ro";

export type ProdusCatalog = ProdusFiltrabil & { slug: string; card: React.ReactNode };

export const numarProduse = (n: number, t: Dictionar["catalog"]["numar"]) =>
  (n === 1 ? t.unu : n % 100 >= 20 || (n >= 100 && n % 100 === 0) ? t.deMulte : t.multe).replace("{n}", String(n));

function eticheta(filtru: Filtru, v: string, t: Dictionar["catalog"], litru: string) {
  if (filtru === "volum") return `${formatLitri(Number(v))} ${litru}`;
  if (filtru === "tip") return v === "plata" ? t.plata : t.carbogazoasa;
  if (filtru === "reducere") return t.cuReducere;
  const n = Number(v);
  return n === 1 ? t.bucata : (n % 100 >= 20 ? t.deBucati : t.bucati).replace("{n}", v);
}

const pastila =
  "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-control border border-linie-camp bg-suprafata px-4 text-sm font-bold whitespace-nowrap lg:px-3.5 select-none hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-suprafata has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary";

/* pe ecran lat fiecare filtru e un singur comutator din segmente, ca toate să încapă pe un rând */
const grup = "flex flex-wrap gap-2 lg:gap-0 lg:overflow-hidden lg:rounded-control lg:border lg:border-linie-camp";
const segment =
  "lg:min-w-11 lg:justify-center lg:rounded-none lg:border-0 lg:px-2.5 lg:has-focus-visible:-outline-offset-2 lg:has-checked:has-focus-visible:outline-suprafata";

/** La mărimea pachetului, pe ecran lat se vede numai numărul; titlul grupului spune restul. */
function textSegment(filtru: Filtru, v: string, t: Dictionar["catalog"], litru: string) {
  const text = eticheta(filtru, v, t, litru);
  if (filtru !== "pachet" || !text.startsWith(v)) return text;
  return (
    <>
      {v}
      <span className="lg:sr-only">{text.slice(v.length)}</span>
    </>
  );
}

const citeste = (form: HTMLFormElement): Alegere => {
  const bifat = (selector: string) => form.querySelector<HTMLInputElement>(`${selector}:checked`)?.value ?? "";
  return {
    volum: bifat('[data-filtru="volum"]'),
    pachet: bifat('[data-filtru="pachet"]'),
    tip: bifat('[data-filtru="tip"]'),
    reducere: bifat('[data-filtru="reducere"]'),
    sortare: (form.querySelector<HTMLSelectElement>("[data-sortare]")?.value || "recomandate") as Sortare,
  };
};

export function FiltreProduse({ produse, texte: t, litru }: { produse: ProdusCatalog[]; texte: Dictionar["catalog"]; litru: string }) {
  const id = useId();
  const [alegere, setAlegere] = useState(faraFiltre);
  // ce a fost bifat înainte de hidratare rămâne valabil
  const preia = useCallback((form: HTMLFormElement | null) => {
    if (form) setAlegere(citeste(form));
  }, []);

  const facete = valoriFiltre(produse);
  const sePoateSorta = produse.length > 1;
  const loc = locuri(produse);
  const ordonate = produse.map((p, i) => ({ p, loc: loc[i] })).sort((a, b) => a.loc[alegere.sortare] - b.loc[alegere.sortare]);
  const numar = numarProduse(produse.filter((p) => vizibil(p, alegere)).length, t.numar);
  const active = facete.filter(({ filtru }) => alegere[filtru]).length;
  const radacina = `[data-catalog="${id}"]`;

  return (
    <form
      ref={preia}
      data-catalog={id}
      // `dialog` în afara unui dialog nu trimite nimic: Enter nu schimbă adresa
      method="dialog"
      autoComplete="off"
      onChange={(e) => setAlegere(citeste(e.currentTarget))}
      onReset={() => setAlegere(faraFiltre)}
    >
      <style dangerouslySetInnerHTML={{ __html: reguliCss(radacina, produse) }} />

      {sePoateSorta && (
        <div className="mb-4 lg:mb-6">
          <div className="flex items-center justify-between gap-4 lg:hidden">
            <button
              type="button"
              popoverTarget={`${id}-panou`}
              className="inline-flex min-h-12 items-center gap-2 rounded-control border border-ink bg-suprafata px-5 font-bold"
            >
              <Iconita nume="meniu" />
              {t.filtreSiSortare}
              {active > 0 && <span className="rounded-camp bg-ink px-2 text-sm text-suprafata tabular-nums">{active}</span>}
            </button>
            <p data-numar className="text-sm text-ink-slab">
              {numar}
            </p>
          </div>

          <div id={`${id}-panou`} popover="auto" className="panou-filtre">
            {/* pe ecran lat totul stă pe un rând, cu ordinea la dreapta, ca produsele să se vadă din primul ecran */}
            <div className="flex flex-col gap-5 lg:flex-row lg:flex-wrap lg:items-end lg:gap-x-3 lg:gap-y-3">
              {facete.map(({ filtru, valori }) => (
                <fieldset key={filtru} className="min-w-0">
                  <legend className="mb-2 text-sm text-ink-slab">{t[filtru]}</legend>
                  <div className={grup}>
                    {filtru === "reducere" ? (
                      <label className={cx(pastila, segment, "gap-2")}>
                        <input type="checkbox" name={`${id}-${filtru}`} value="da" data-filtru={filtru} className="sr-only" />
                        <Iconita nume="eticheta" className="size-4 lg:hidden" />
                        {t.cuReducere}
                      </label>
                    ) : (
                      ["", ...valori].map((v) => (
                        <label key={v} className={cx(pastila, segment)}>
                          <input type="radio" name={`${id}-${filtru}`} value={v} data-filtru={filtru} defaultChecked={!v} className="sr-only" />
                          {v ? textSegment(filtru, v, t, litru) : filtru === "volum" ? t.toate : t.oricare}
                        </label>
                      ))
                    )}
                  </div>
                </fieldset>
              ))}
              {/* ordinea e o listă: patru segmente n-ar mai încăpea lângă filtre */}
              <div className="min-w-0 lg:ml-auto">
                <label htmlFor={`${id}-sortare`} className="mb-2 block text-sm text-ink-slab">
                  {t.sortare}
                </label>
                <span className="relative block">
                  <select
                    id={`${id}-sortare`}
                    name={`${id}-sortare`}
                    data-sortare
                    defaultValue="recomandate"
                    className="min-h-11 w-full lg:min-h-11.5 cursor-pointer appearance-none rounded-control border border-linie-camp bg-suprafata pr-10 pl-3.5 text-sm font-bold hover:border-ink"
                  >
                    {sortari.map((s) => (
                      <option key={s} value={s}>
                        {t.sortari[s]}
                      </option>
                    ))}
                  </select>
                  <Iconita nume="chevron-jos" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 lg:basis-full lg:pt-0">
                {/* pe ecran lat numărul apare numai cât lista e filtrată; totalul e deja sus */}
                <p data-numar aria-live="polite" className={cx("hidden text-sm text-ink-slab lg:block", !active && "lg:sr-only")}>
                  {numar}
                </p>
                <button type="reset" data-sterge className="min-h-11 items-center gap-2 text-sm font-bold text-primary underline underline-offset-4">
                  <Iconita nume="inchide" className="size-4" />
                  {t.sterge}
                </button>
                <button
                  type="button"
                  popoverTarget={`${id}-panou`}
                  popoverTargetAction="hide"
                  className="ml-auto min-h-12 rounded-control bg-primary px-6 font-bold text-suprafata lg:hidden"
                >
                  {t.vezi}
                </button>
              </div>
            </div>
          </div>
          {/* fără JavaScript numărul n-ar urma filtrele */}
          <noscript>
            <style>{"[data-numar]{visibility:hidden}"}</style>
          </noscript>
        </div>
      )}

      <ul className="grid grid-cols-1 gap-3 min-[30rem]:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {ordonate.map(({ p, loc }) => (
          <li
            key={p.slug}
            data-produs
            data-volum={valoare.volum(p)}
            data-pachet={valoare.pachet(p)}
            data-tip={valoare.tip(p)}
            data-reducere={valoare.reducere(p)}
            style={Object.fromEntries(sortari.map((s) => [`--loc-${s}`, loc[s]])) as React.CSSProperties}
          >
            {p.card}
          </li>
        ))}
      </ul>

      <div data-gol className="rounded-card border bg-suprafata">
        <StareGoala
          titlu={t.faraRezultate.titlu}
          text={t.faraRezultate.text}
          actiune={
            <Buton type="reset" varianta="secundar">
              {t.sterge}
            </Buton>
          }
        />
      </div>
    </form>
  );
}
