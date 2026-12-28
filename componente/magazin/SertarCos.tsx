"use client";

/**
 * Sertarul de coș, pe `<dialog>`: focusul rămâne înăuntru, Esc închide, iar
 * focusul revine la butonul care l-a deschis. După ștergerea unei linii focusul
 * trece la linia următoare. Mesajele toast se mută în sertar cât e deschis,
 * altfel ar sta sub voal și nu ar putea fi închise: au loc în flux, sub antet,
 * deci nu acoperă nimic. Pe ecrane scunde se derulează tot sertarul. Sumele vin calculate de la server
 * (Task 15); componenta doar le afișează.
 */
import { useContext, useEffect, useId, useRef } from "react";
import { BaraLivrare, type TexteBaraLivrare } from "@/componente/magazin/BaraLivrare";
import { Buton } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";
import { SelectorCantitate, type TexteCantitate } from "@/componente/ui/SelectorCantitate";
import { Incarcare, StareEroare, StareGoala } from "@/componente/ui/Stari";
import { GazdaToast } from "@/componente/ui/Toast";
import { formatLei } from "@/lib/preturi/format";

export type TexteSertar = {
  titlu: string;
  inchide: string;
  moneda: string;
  subtotal: string;
  comanda: string;
  livrareLaComanda: string;
  elimina: string;
  seIncarca: string;
  gol: { titlu: string; text: string; actiune: string };
  eroare: { titlu: string; text: string; actiune: string };
  recomandare: string;
  cantitate: TexteCantitate;
  livrare: TexteBaraLivrare;
};

export type LinieSertar = {
  id: string;
  nume: string;
  detalii: string;
  /** Fotografia produsului, mică. */
  imagine: React.ReactNode;
  /** Totalul liniei, în bani. */
  total: number;
  cantitate: number;
};

export function SertarCos({
  deschis,
  laInchidere,
  stare = "gata",
  linii,
  subtotal,
  pragGratuit,
  hrefComanda,
  hrefProduse,
  laCantitate,
  laStergere,
  laReincercare,
  recomandare,
  texte,
}: {
  deschis: boolean;
  laInchidere: () => void;
  stare?: "gata" | "incarcare" | "eroare";
  linii: LinieSertar[];
  subtotal: number;
  /** Lipsește când zona nu are prag de livrare gratuită. */
  pragGratuit?: number;
  hrefComanda: string;
  hrefProduse: string;
  laCantitate: (id: string, cantitate: number) => void;
  laStergere: (id: string) => void;
  laReincercare?: () => void;
  recomandare?: React.ReactNode;
  texte: TexteSertar;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titlu = useId();
  const gol = stare === "gata" && linii.length === 0;
  const antet = useRef<HTMLHeadingElement>(null);
  const inchidere = useRef<HTMLButtonElement>(null);
  const gazdaToast = useContext(GazdaToast);
  const locMesaje = useRef<HTMLDivElement>(null);
  /** Linia cerută la ștergere, până dispare din listă. */
  const stearsa = useRef<{ id: string; pozitie: number } | null>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (deschis && !element.open) {
      element.showModal();
      // titlul poate primi focus (tabIndex -1), deci îl punem explicit pe închidere
      inchidere.current?.focus();
    }
    if (!deschis && element.open) element.close();
  }, [deschis]);

  useEffect(() => {
    if (!deschis) return;
    gazdaToast?.(locMesaje.current);
    return () => gazdaToast?.(null);
  }, [deschis, gazdaToast]);

  // elementul cu focus poate dispărea (linie ștearsă, „Reîncearcă”)
  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) return;
    const cerut = stearsa.current;
    if (cerut && !linii.some((linie) => linie.id === cerut.id)) {
      stearsa.current = null;
      const ramase = element.querySelectorAll<HTMLElement>("[data-linie]");
      (ramase[Math.min(cerut.pozitie, ramase.length - 1)] ?? antet.current)?.focus();
    } else if (document.activeElement === document.body || document.activeElement === element) {
      antet.current?.focus();
    }
  }, [linii, stare]);

  // La ascunderea paginii (cacheComponents) sertarul nu trebuie să rămână modal.
  useEffect(() => {
    const element = dialog.current;
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titlu}
      onClose={laInchidere}
      // click pe voal, în afara conținutului
      onClick={(e) => e.target === e.currentTarget && laInchidere()}
      className="sertar mt-auto ml-auto h-[88dvh] max-h-none w-full max-w-full flex-col overflow-hidden rounded-t-2xl bg-suprafata text-ink shadow-mare open:flex sm:mt-0 sm:h-dvh sm:w-112 sm:rounded-t-none sm:rounded-l-2xl [@media(height<34rem)]:overflow-y-auto"
    >
      <div className="shrink-0 border-b px-6 py-3">
        <div className="flex items-center justify-between gap-4">
          <h2 ref={antet} id={titlu} tabIndex={-1} className="text-2xl">
            {texte.titlu}
          </h2>
          <button
            ref={inchidere}
            type="button"
            onClick={laInchidere}
            aria-label={texte.inchide}
            className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-suprafata active:bg-apa-lumina"
          >
            <Iconita nume="inchide" />
          </button>
        </div>
      </div>

      <div ref={locMesaje} className="shrink-0" />

      <div className="min-h-0 flex-1 overflow-y-auto px-6 [@media(height<34rem)]:min-h-fit [@media(height<34rem)]:flex-none [@media(height<34rem)]:overflow-visible">
        {stare === "incarcare" && <Incarcare eticheta={texte.seIncarca} />}

        {stare === "eroare" && (
          <StareEroare
            className="my-4"
            titlu={texte.eroare.titlu}
            text={texte.eroare.text}
            actiune={
              <Buton varianta="secundar" marime="mic" iconita="repeta" onClick={laReincercare}>
                {texte.eroare.actiune}
              </Buton>
            }
          />
        )}

        {gol && (
          <StareGoala
            titlu={texte.gol.titlu}
            text={texte.gol.text}
            actiune={
              <Buton href={hrefProduse} iconitaDupa="sageata">
                {texte.gol.actiune}
              </Buton>
            }
          />
        )}

        {stare === "gata" && !gol && (
          <>
            {pragGratuit !== undefined && (
              <div className="pt-2 pb-4">
                <BaraLivrare subtotal={subtotal} prag={pragGratuit} texte={texte.livrare} />
              </div>
            )}
            <ul>
              {linii.map((linie, pozitie) => (
                <li key={linie.id} data-linie tabIndex={-1} className="flex gap-4 border-b py-4 -outline-offset-2!">
                  <div className="h-20 w-16 shrink-0 overflow-hidden rounded-camp bg-spuma [&>img]:size-full [&>img]:object-cover">
                    {linie.imagine}
                  </div>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-titlu leading-snug">{linie.nume}</p>
                        <p className="text-sm text-ink-slab">{linie.detalii}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          stearsa.current = { id: linie.id, pozitie };
                          laStergere(linie.id);
                        }}
                        aria-label={`${texte.elimina}: ${linie.nume}`}
                        className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-slab hover:bg-fundal-eroare hover:text-eroare active:scale-90"
                      >
                        <Iconita nume="sterge" className="size-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <SelectorCantitate
                        texte={texte.cantitate}
                        valoare={linie.cantitate}
                        laSchimbare={(n) => laCantitate(linie.id, n)}
                      />
                      <p className="font-titlu text-lg whitespace-nowrap tabular-nums">
                        {formatLei(linie.total)} {texte.moneda}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            {recomandare && (
              <div className="mb-4 space-y-2 rounded-card bg-nisip p-4">
                <p className="text-sm font-bold">{texte.recomandare}</p>
                {recomandare}
              </div>
            )}
          </>
        )}
      </div>

      {stare === "gata" && !gol && (
        <div className="shrink-0 space-y-3 border-t px-6 py-4">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-bold">{texte.subtotal}</p>
            <p className="font-titlu text-2xl tabular-nums">
              {formatLei(subtotal)} {texte.moneda}
            </p>
          </div>
          <p className="text-sm text-ink-slab">{texte.livrareLaComanda}</p>
          <Buton href={hrefComanda} varianta="cumpara" marime="mare" iconitaDupa="sageata" className="w-full">
            {texte.comanda}
          </Buton>
        </div>
      )}
    </dialog>
  );
}
