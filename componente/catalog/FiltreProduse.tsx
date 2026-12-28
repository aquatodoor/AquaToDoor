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
  "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-control border border-linie-camp bg-suprafata px-4 text-sm font-bold whitespace-nowrap select-none hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-suprafata has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary";

const citeste = (form: HTMLFormElement): Alegere => {
  const bifat = (selector: string) => form.querySelector<HTMLInputElement>(`${selector}:checked`)?.value ?? "";
  return {
    volum: bifat('[data-filtru="volum"]'),
    pachet: bifat('[data-filtru="pachet"]'),
    tip: bifat('[data-filtru="tip"]'),
    reducere: bifat('[data-filtru="reducere"]'),
    sortare: (bifat("[data-sortare]") || "recomandate") as Sortare,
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
        <div className="mb-4 lg:mb-8">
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
            {/* pe ecran lat: filtrele pe un rând; dedesubt numărul în stânga și ordinea în dreapta */}
            <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-x-8 lg:gap-y-6">
              {facete.length > 0 && (
                <div className="flex flex-col gap-5 lg:col-span-2 lg:flex-row lg:flex-wrap lg:gap-x-10 lg:gap-y-4 lg:border-b lg:pb-6">
                  {facete.map(({ filtru, valori }) => (
                    <fieldset key={filtru} className="min-w-0">
                      <legend className="mb-2 text-sm text-ink-slab">{t[filtru]}</legend>
                      <div className="flex flex-wrap gap-2">
                        {filtru === "reducere" ? (
                          <label className={cx(pastila, "gap-2")}>
                            <input type="checkbox" name={`${id}-${filtru}`} value="da" data-filtru={filtru} className="sr-only" />
                            <Iconita nume="eticheta" className="size-4" />
                            {t.cuReducere}
                          </label>
                        ) : (
                          ["", ...valori].map((v) => (
                            <label key={v} className={pastila}>
                              <input type="radio" name={`${id}-${filtru}`} value={v} data-filtru={filtru} defaultChecked={!v} className="sr-only" />
                              {v ? eticheta(filtru, v, t, litru) : filtru === "volum" ? t.toate : t.oricare}
                            </label>
                          ))
                        )}
                      </div>
                    </fieldset>
                  ))}
                </div>
              )}
              <fieldset className="min-w-0 lg:col-start-2 lg:row-start-2 lg:flex lg:items-center lg:gap-3">
                <legend className="mb-2 text-sm text-ink-slab lg:sr-only">{t.sortare}</legend>
                <span aria-hidden className="hidden text-sm text-ink-slab lg:block">
                  {t.sortare}
                </span>
                <div className="flex flex-wrap gap-2 lg:gap-0 lg:overflow-hidden lg:rounded-control lg:border lg:border-linie-camp">
                  {sortari.map((s) => (
                    <label key={s} className={cx(pastila, "lg:rounded-none lg:border-0 lg:has-focus-visible:-outline-offset-2 lg:has-checked:has-focus-visible:outline-suprafata")}>
                      <input type="radio" name={`${id}-sortare`} value={s} data-sortare defaultChecked={s === "recomandate"} className="sr-only" />
                      {t.sortari[s]}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1 lg:col-start-1 lg:row-start-2 lg:pt-0">
                <p data-numar aria-live="polite" className="hidden text-sm text-ink-slab lg:block">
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
