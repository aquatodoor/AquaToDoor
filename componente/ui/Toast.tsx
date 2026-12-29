"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Iconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";

export type MesajToast = {
  ton: "succes" | "eroare" | "info";
  titlu: string;
  text?: string;
};

const Context = createContext<((mesaj: MesajToast) => void) | null>(null);

/**
 * Un `<dialog>` modal își anunță aici locul pentru mesaje cât e deschis: tot ce
 * e în afara lui stă sub voal și este inert.
 */
export const GazdaToast = createContext<((loc: HTMLElement | null) => void) | null>(null);

export function useToast() {
  const arata = useContext(Context);
  if (!arata) throw new Error("useToast() cere <FurnizorToast> deasupra.");
  return arata;
}

/** Erorile rămân până sunt închise; restul dispar singure. */
const DURATA = 6000;

export function FurnizorToast({
  texte,
  children,
}: {
  texte: { regiune: string; inchide: string };
  children: React.ReactNode;
}) {
  const [mesaje, setMesaje] = useState<(MesajToast & { id: number })[]>([]);
  const [gazda, setGazda] = useState<HTMLElement | null>(null);
  const urmator = useRef(0);
  const regiuneRef = useRef<HTMLElement>(null);
  /** Ultimul element din afara mesajelor de unde a venit focusul. */
  const inapoi = useRef<HTMLElement | null>(null);
  /** Butonul dintr-un mesaj care avea focusul când s-a schimbat ce se vede. */
  const folosit = useRef<Element | null>(null);
  /** Mesajul a fost închis de la tastatură: numai atunci pagina poate urma focusul. */
  const cuTastatura = useRef(false);
  const locAnterior = useRef<HTMLElement | null>(null);

  const retine = useCallback(() => {
    if (regiuneRef.current?.contains(document.activeElement)) folosit.current = document.activeElement;
  }, []);

  const arata = useCallback(
    (mesaj: MesajToast) => {
      retine();
      urmator.current += 1;
      const id = urmator.current;
      setMesaje((lista) => {
        const toate = [...lista, { ...mesaj, id }];
        if (toate.length <= 3) return toate;
        // cel mult trei deodată: pleacă întâi cel mai vechi care nu e eroare
        const vechi = lista.findIndex((m) => m.ton !== "eroare");
        toate.splice(Math.max(vechi, 0), 1);
        return toate;
      });
    },
    [retine],
  );

  const inchide = useCallback(
    (id: number, tastatura: boolean) => {
      retine();
      cuTastatura.current = tastatura;
      setMesaje((lista) => lista.filter((m) => m.id !== id));
    },
    [retine],
  );

  const muta = useCallback(
    (loc: HTMLElement | null) => {
      retine();
      setGazda(loc);
    },
    [retine],
  );

  // elementul cu focus a dispărut: trece la mesajul rămas, altfel de unde a venit
  useEffect(() => {
    // și la închiderea sertarului: el poate reda focusul unui mesaj care s-a mutat
    const pierdut = locAnterior.current !== null && gazda === null && document.activeElement === document.body;
    locAnterior.current = gazda;
    // un mesaj nou nu mută focusul: doar dispariția elementului care îl avea
    const disparut = folosit.current !== null && !folosit.current.isConnected;
    // cu mouse-ul, cu degetul sau de la sine, pagina rămâne unde e
    const optiuni = { preventScroll: !cuTastatura.current };
    folosit.current = null;
    cuTastatura.current = false;
    if (!disparut && !pierdut) return;
    const ramas = [...(regiuneRef.current?.querySelectorAll<HTMLElement>("[data-inchide-mesaj]") ?? [])].at(-1);
    if (ramas) return ramas.focus(optiuni);
    const dialog = gazda?.closest("dialog");
    const tinta = inapoi.current;
    if (tinta?.isConnected && (!dialog || dialog.contains(tinta))) return tinta.focus(optiuni);
    if (dialog) return dialog.querySelector<HTMLElement>("button, a[href]")?.focus(optiuni);
    const continut = document.querySelector("main");
    continut?.setAttribute("tabindex", "-1");
    continut?.focus({ preventScroll: true });
  }, [mesaje, gazda]);

  // Regiunea există mereu, ca mesajele noi să fie anunțate. Pe pagină plutește:
  // sus pe telefon, ca să nu acopere butonul apăsat. În sertar stă în flux, cu
  // un singur mesaj, ca să nu acopere închiderea sau comanda; o eroare are
  // întâietate față de ce a venit după ea.
  const inSertar = mesaje.findLast((m) => m.ton === "eroare") ?? mesaje.at(-1);
  const vizibile = gazda ? (inSertar ? [inSertar] : []) : mesaje;

  const regiune = (
    <section
      ref={regiuneRef}
      aria-label={texte.regiune}
      aria-live="polite"
      onFocus={(e) => {
        const de = e.relatedTarget as HTMLElement | null;
        if (de && !e.currentTarget.contains(de)) inapoi.current = de;
      }}
      className={
        gazda
          ? "flex flex-col [&:not(:empty)]:px-4 [&:not(:empty)]:py-2"
          : "pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col items-center gap-3 sm:top-auto sm:bottom-[calc(var(--peste-bare,4.5rem)+env(safe-area-inset-bottom))] sm:left-auto sm:items-end lg:bottom-4"
      }
    >
      {vizibile.map((mesaj) => (
        <Toast
          key={mesaj.id}
          mesaj={mesaj}
          textInchide={texte.inchide}
          laInchidere={(tastatura) => inchide(mesaj.id, tastatura)}
          compact={gazda !== null}
        />
      ))}
    </section>
  );

  return (
    <Context.Provider value={arata}>
      <GazdaToast.Provider value={muta}>
        {children}
        {gazda ? createPortal(regiune, gazda) : regiune}
      </GazdaToast.Provider>
    </Context.Provider>
  );
}

export function Toast({
  mesaj,
  textInchide,
  laInchidere,
  compact = false,
}: {
  mesaj: MesajToast;
  textInchide: string;
  /** Fără el, mesajul e afișat static (de exemplu în /design-system). */
  laInchidere?: (cuTastatura: boolean) => void;
  /** În sertar: mai scund și fără umbră. */
  compact?: boolean;
}) {
  const [oprit, setOprit] = useState(false);
  const inchide = useRef(laInchidere);
  useEffect(() => {
    inchide.current = laInchidere;
  });
  const dispare = mesaj.ton !== "eroare" && Boolean(laInchidere);

  useEffect(() => {
    if (!dispare || oprit) return;
    const temporizator = setTimeout(() => inchide.current?.(false), DURATA);
    return () => clearTimeout(temporizator);
  }, [dispare, oprit]);

  const iconita = { succes: "bifa", eroare: "atentie", info: "info" } as const;

  return (
    <div
      role={mesaj.ton === "eroare" ? "alert" : undefined}
      onPointerEnter={() => setOprit(true)}
      onPointerLeave={() => setOprit(false)}
      // focusul pus de program după un clic nu oprește dispariția
      onFocus={(e) => setOprit(e.target.matches(":focus-visible"))}
      onBlur={() => setOprit(false)}
      className={cx(
        "pointer-events-auto flex w-full animate-apare items-start border bg-suprafata",
        compact ? "gap-3 rounded-camp p-3 shadow-mica" : "max-w-sm gap-4 rounded-card p-4 shadow-mare",
      )}
    >
      {/* în sertarul unui telefon îngust textul are nevoie de tot locul */}
      <span className={cx("mt-1 grid size-10 shrink-0 place-items-center", compact && "max-[22rem]:hidden")}>
        <span
          className={cx(
            "grid size-10 place-items-center rounded-full",
            mesaj.ton === "succes" && "bg-fundal-succes text-succes",
            mesaj.ton === "eroare" && "bg-fundal-eroare text-eroare",
            mesaj.ton === "info" && "bg-spuma text-primary",
          )}
        >
          <Iconita nume={iconita[mesaj.ton]} />
        </span>
      </span>
      <div className="min-w-0 flex-1 self-center">
        <p className="font-bold">{mesaj.titlu}</p>
        {mesaj.text && <p className="text-sm text-ink-slab">{mesaj.text}</p>}
      </div>
      <button
        type="button"
        data-inchide-mesaj
        // un clic venit de la tastatură nu are număr de apăsări
        onClick={(e) => laInchidere?.(e.detail === 0)}
        aria-label={textInchide}
        className={cx(
          "grid size-11 shrink-0 place-items-center rounded-full text-ink hover:bg-spuma active:bg-apa-lumina",
          compact ? "-mt-1 -mr-1" : "-mt-2 -mr-2",
        )}
      >
        <Iconita nume="inchide" className="size-4" />
      </button>
    </div>
  );
}
