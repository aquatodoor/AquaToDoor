"use client";

/**
 * Hotărăște dacă scena vie pornește și când. Nu importă three: codul 3D se
 * descarcă numai după încărcarea paginii, în timp liber și cu scena aproape de
 * ecran. Până atunci, și oriunde una dintre condiții nu e îndeplinită, rămâne
 * fotografia randată de dedesubt, la aceleași dimensiuni.
 */
import { useEffect, useRef } from "react";
import { anuntaPeCeilalti, elibereaza, inscrie, ocupa, type Scena } from "./coordonator";
import type { NumeScena } from "./peisaj/peisaje";

type Navigator_ = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** WebGL2 cu ținte în virgulă mobilă și, dacă se cere, placă grafică reală. */
function areGrafica(oriceFel: boolean): boolean {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: !oriceFel });
  if (!gl) return false;
  const tinte = gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float");
  const nume = gl.getExtension("WEBGL_debug_renderer_info");
  const placa = nume ? String(gl.getParameter(nume.UNMASKED_RENDERER_WEBGL)) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return Boolean(tinte) && (oriceFel || !/swiftshader|llvmpipe|software/i.test(placa));
}

const miscareRedusa = () => matchMedia("(prefers-reduced-motion: reduce)");

export function PornitorScena({ permiteForta = false, peisaj }: { permiteForta?: boolean; /** Fără nume pornește scena de sus. */ peisaj?: NumeScena }) {
  const gazda = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = gazda.current;
    const img = element?.parentElement?.querySelector("img");
    if (!element || !img) return;
    // parametrul ?scena=3d|static există numai în dezvoltare și testare
    const parametri = permiteForta ? new URLSearchParams(window.location.search) : null;
    const cerut = parametri?.get("scena") ?? null;
    if (cerut === "static") return;
    const fortat = cerut === "3d";
    // testele care verifică altceva decât cadența nu trebuie să depindă de viteza mașinii
    const ignoraCadenta = fortat && parametri?.get("cadenta") === "libera";
    if (!fortat) {
      const n = navigator as Navigator_;
      if (miscareRedusa().matches || n.connection?.saveData) return;
      if ((n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency || 8) < 4) return;
    }

    // fâșia de apă a subsolului e mică și ușoară: merge și lângă o altă scenă
    const insotitoare = peisaj === "subsol";

    let anulare: AbortController | null = null;
    let opreste: (() => void) | null = null;
    let renuntat = false;
    let aproape = false;
    let liber = 0;
    let primulCadru = 0;

    const inchide = () => {
      anulare?.abort();
      opreste?.();
      opreste = null;
      clearTimeout(primulCadru);
      const eraActiva = anulare !== null;
      anulare = null;
      element.style.opacity = "0";
      element.dataset.scena = "statica";
      if (eraActiva) elibereaza(scena);
    };
    const renunta = () => {
      renuntat = true;
      inchide();
    };

    const deschide = async () => {
      if (anulare || renuntat || !aproape) return;
      if (!areGrafica(fortat)) {
        renuntat = true;
        return;
      }
      if (!insotitoare && !ocupa(scena)) return;
      const control = (anulare = new AbortController());
      try {
        await img.decode();
        const optiuni = {
          gazda: element,
          img,
          semnal: control.signal,
          laPrimulCadru: () => {
            clearTimeout(primulCadru);
            element.style.opacity = "1";
            element.dataset.scena = "animata";
          },
          laRenuntare: renunta,
          ignoraCadenta,
        };
        // două motoare: cel al scenei de sus (three) și cel al peisajelor, de câțiva KB
        const oprire = peisaj
          ? await import("./peisaj/porneste").then((m) => (control.signal.aborted ? null : m.porneste({ ...optiuni, peisaj })))
          : await import("./motor/porneste").then((m) => (control.signal.aborted ? null : m.porneste(optiuni)));
        if (!oprire) return;
        if (control.signal.aborted) return oprire();
        opreste = oprire;
        // dacă nu apare niciun cadru (pagină în fundal, grafică blocată), nu se arată nimic
        if (!ignoraCadenta && element.dataset.scena !== "animata" && !document.hidden) primulCadru = window.setTimeout(renunta, 8000);
      } catch (eroare) {
        console.warn("Scena animată nu a pornit; rămâne imaginea.", eroare);
        if (!control.signal.aborted) renunta();
      }
    };

    const scena: Scena = {
      vizibil: () => {
        const { top, bottom } = img.getBoundingClientRect();
        return Math.max(0, Math.min(bottom, window.innerHeight) - Math.max(top, 0)) / window.innerHeight;
      },
      sePoateInchide: () => !aproape,
      inchide,
      incearca: () => void deschide(),
    };
    const retrage = insotitoare ? () => {} : inscrie(scena);

    const observator = new IntersectionObserver(
      ([intrare]) => {
        aproape = intrare.isIntersecting;
        if (aproape) void deschide();
        else if (anulare && insotitoare) inchide();
        else if (anulare) anuntaPeCeilalti(scena);
      },
      // și treptele de pe drum: o scenă care așteaptă lângă alta mai încearcă pe măsură ce intră în ecran
      { rootMargin: "200px", threshold: [0, 0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] },
    );

    // după conținutul paginii: `load`, apoi un moment liber
    const asteapta = () => {
      const pornire = () => observator.observe(img);
      // Safari nu are requestIdleCallback
      liber = typeof requestIdleCallback === "function" ? requestIdleCallback(pornire, { timeout: 2500 }) : window.setTimeout(pornire, 600);
    };
    if (document.readyState === "complete") asteapta();
    else window.addEventListener("load", asteapta, { once: true });

    // fereastra și-a schimbat forma și `<picture>` arată alt cadru
    let raport = 0;
    const alta = () => {
      const nou = Math.round((img.naturalWidth / img.naturalHeight) * 10);
      if (raport && nou !== raport && anulare) {
        inchide();
        void deschide();
      }
      raport = nou;
    };
    alta();
    img.addEventListener("load", alta);

    const miscare = miscareRedusa();
    const laMiscare = () => (miscare.matches && !fortat ? renunta() : undefined);
    miscare.addEventListener("change", laMiscare);

    return () => {
      window.removeEventListener("load", asteapta);
      img.removeEventListener("load", alta);
      miscare.removeEventListener("change", laMiscare);
      observator.disconnect();
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(liber);
      else clearTimeout(liber);
      // la plecarea de pe pagină (și când Next.js doar o ascunde) contextul grafic se eliberează
      inchide();
      retrage();
    };
  }, [permiteForta, peisaj]);

  return (
    <div
      ref={gazda}
      aria-hidden
      data-scena="statica"
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-2500"
    />
  );
}
