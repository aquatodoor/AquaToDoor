"use client";

/**
 * Hotărăște dacă scena vie pornește și când. Nu importă three: codul 3D se
 * descarcă numai după încărcarea paginii, în timp liber și cu scena aproape de
 * ecran. Până atunci, și oriunde una dintre condiții nu e îndeplinită, rămâne
 * fotografia randată de dedesubt, la aceleași dimensiuni.
 */
import { useEffect, useRef } from "react";

/** Cel mult o scenă activă în tot site-ul. */
let ocupata = false;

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

export function PornitorScena({ permiteForta = false }: { permiteForta?: boolean }) {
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
      if (anulare) ocupata = false;
      anulare = null;
      element.style.opacity = "0";
      element.dataset.scena = "statica";
    };
    const renunta = () => {
      renuntat = true;
      inchide();
    };

    const deschide = async () => {
      if (anulare || renuntat || !aproape || ocupata) return;
      if (!areGrafica(fortat)) {
        renuntat = true;
        return;
      }
      ocupata = true;
      const control = (anulare = new AbortController());
      try {
        await img.decode();
        const { porneste } = await import("./motor/porneste");
        if (control.signal.aborted) return;
        const oprire = await porneste({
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
        });
        if (control.signal.aborted) return oprire();
        opreste = oprire;
        // dacă nu apare niciun cadru (pagină în fundal, grafică blocată), nu se arată nimic
        if (!ignoraCadenta && element.dataset.scena !== "animata" && !document.hidden) primulCadru = window.setTimeout(renunta, 8000);
      } catch (eroare) {
        console.warn("Scena animată nu a pornit; rămâne imaginea.", eroare);
        if (!control.signal.aborted) renunta();
      }
    };

    const observator = new IntersectionObserver(
      ([intrare]) => {
        aproape = intrare.isIntersecting;
        if (aproape) void deschide();
      },
      { rootMargin: "200px" },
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
    };
  }, [permiteForta]);

  return (
    <div
      ref={gazda}
      aria-hidden
      data-scena="statica"
      className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-2500"
    />
  );
}
