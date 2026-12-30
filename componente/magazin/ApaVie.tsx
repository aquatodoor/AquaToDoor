"use client";

/**
 * Apa care se mișcă peste fotografia de sus: un film mut, în buclă, care începe
 * exact din momentul fotografiei. Se descarcă după ce pagina e gata; cine cere
 * mișcare redusă sau economie de date rămâne cu fotografia. Un iPhone pe
 * economisire de baterie nu pornește singur filmele: acolo apa pornește la prima
 * atingere. Cum s-a făcut: docs/surse-imagini.md.
 */
import { useEffect, useRef } from "react";

const FILME = {
  lat: new URL("../../resurse/erou/apa-lat.mp4", import.meta.url).href,
  panoramic: new URL("../../resurse/erou/apa-panoramic.mp4", import.meta.url).href,
  inalt: new URL("../../resurse/erou/apa-inalt.mp4", import.meta.url).href,
};

/** iPhone-ul trimite `click` numai de pe butoane și linkuri; `touchend`, de oriunde. */
const GESTURI = ["touchend", "click"] as const;

/** Ce cadru arată acum `<picture>`, după proporția imaginii încărcate. */
function filmul(img: HTMLImageElement): string {
  const raport = img.naturalWidth / img.naturalHeight;
  return raport > 3 ? FILME.panoramic : raport > 1.5 ? FILME.lat : FILME.inalt;
}

/** `className`: aceeași așezare ca a fotografiei, care e în aceeași secțiune. */
export function ApaVie({ className }: { className: string }) {
  const film = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = film.current;
    const img = video?.closest("section")?.querySelector("img");
    if (!video || !img) return;
    const miscareRedusa = matchMedia("(prefers-reduced-motion: reduce)");
    const economie = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

    let gata = false;
    let peEcran = false;
    const ascunde = () => {
      video.pause();
      video.style.opacity = "0";
    };
    const regleaza = () => {
      if (!gata || !peEcran || document.hidden || miscareRedusa.matches || economie) return miscareRedusa.matches ? ascunde() : video.pause();
      const url = filmul(img);
      if (video.getAttribute("src") !== url) {
        video.style.opacity = "0";
        video.src = url;
      }
      // refuzat (economie de baterie): fotografia rămâne până la prima atingere
      video.play().catch((e: DOMException) => {
        if (e.name === "NotAllowedError") for (const gest of GESTURI) document.addEventListener(gest, regleaza, { once: true });
      });
    };
    const porneste = () => {
      gata = true;
      regleaza();
    };
    const arata = () => (video.style.opacity = "1");

    const observator = new IntersectionObserver(([intrare]) => {
      peEcran = intrare.isIntersecting;
      regleaza();
    });
    observator.observe(img);
    video.addEventListener("playing", arata);
    // fereastra și-a schimbat forma și `<picture>` arată alt cadru
    img.addEventListener("load", regleaza);
    document.addEventListener("visibilitychange", regleaza);
    miscareRedusa.addEventListener("change", regleaza);
    if (document.readyState === "complete") porneste();
    else window.addEventListener("load", porneste, { once: true });

    return () => {
      window.removeEventListener("load", porneste);
      video.removeEventListener("playing", arata);
      img.removeEventListener("load", regleaza);
      document.removeEventListener("visibilitychange", regleaza);
      for (const gest of GESTURI) document.removeEventListener(gest, regleaza);
      miscareRedusa.removeEventListener("change", regleaza);
      observator.disconnect();
      video.pause();
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0">
      <video ref={film} data-apa muted loop playsInline disablePictureInPicture preload="none" tabIndex={-1} style={{ opacity: 0 }} className={`transition-opacity duration-300 ${className}`} />
    </div>
  );
}
