"use client";

/**
 * Ce nu poate face HTML-ul singur în antet: marchează pagina curentă, închide
 * meniurile după navigare, la Esc și la click în afară, ține focusul în meniul
 * de pe telefon și lipește antetul de marginea de sus pe ecran lat. Fără el
 * toate legăturile și meniurile merg.
 */
import { usePathname } from "next/navigation";
import { useLimba } from "@/componente/magazin/Legatura";
import { useEffect, useLayoutEffect } from "react";
import { localizeaza } from "@/lib/seo/limbi";

const panouri = () => document.querySelectorAll<HTMLDetailsElement>("details[data-meniu][open]");
const foi = () => document.querySelectorAll<HTMLElement>("[data-meniu-mobil]:popover-open");

function inchideTot() {
  for (const panou of panouri()) panou.open = false;
  for (const foaie of foi()) foaie.hidePopover();
}

export function StareNavigare() {
  const cale = usePathname();
  const limba = useLimba();

  // pagina ascunsă de Next.js (cacheComponents) nu rămâne cu meniul deschis
  useLayoutEffect(() => inchideTot, [cale]);

  useEffect(() => {
    for (const legatura of document.querySelectorAll<HTMLAnchorElement>("a[data-nav]")) {
      const tinta = legatura.getAttribute("href")!;
      const sectiune = legatura.dataset.sectiune && localizeaza(legatura.dataset.sectiune, limba);
      // „/” conține tot, deci nu marchează decât pagina principală
      const inauntru = (tinta !== localizeaza("/", limba) && cale.startsWith(`${tinta}/`)) || (sectiune && cale.startsWith(`${sectiune}/`));
      if (cale === tinta) legatura.setAttribute("aria-current", "page");
      else if (inauntru) legatura.setAttribute("aria-current", "true");
      else legatura.removeAttribute("aria-current");
    }
  }, [cale, limba]);

  useEffect(() => {
    const antete = () => document.querySelectorAll<HTMLElement>("[data-antet]");
    // de la această lățime meniul e în antet, iar antetul stă lipit sus
    const lat = window.matchMedia("(width >= 64rem)");
    const derulare = () => {
      for (const antet of antete()) antet.toggleAttribute("data-derulat", lat.matches && window.scrollY > 4);
    };
    for (const antet of antete()) antet.dataset.lipit = "";
    derulare();

    const click = (e: MouseEvent) => {
      const tinta = e.target as Element;
      // și legătura spre pagina curentă închide meniul
      if (tinta.closest("[data-meniu] a, [data-meniu-mobil] a")) inchideTot();
      for (const panou of panouri()) if (!panou.contains(tinta)) panou.open = false;
    };
    const tasta = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      for (const panou of panouri()) {
        const avea = panou.contains(document.activeElement);
        panou.open = false;
        if (avea) panou.querySelector("summary")?.focus();
      }
    };
    // cu Tab dincolo de panou, el nu mai rămâne peste pagină
    const focus = (e: FocusEvent) => {
      for (const panou of panouri()) if (!panou.contains(e.target as Node)) panou.open = false;
    };
    // cât foaia e deschisă, restul paginii nu primește focus și nu se citește
    let oprite: Element[] = [];
    const elibereaza = () => {
      for (const element of oprite) element.removeAttribute("inert");
      oprite = [];
    };
    const inainte = (e: Event) => {
      const foaie = e.target as HTMLElement;
      // înainte de închidere, ca focusul să se poată întoarce la butonul din antet
      if (foaie.matches?.("[data-meniu-mobil]") && (e as ToggleEvent).newState === "closed") elibereaza();
    };
    const dupa = (e: Event) => {
      const foaie = e.target as HTMLElement;
      if (!foaie.matches?.("[data-meniu-mobil]") || !foaie.matches(":popover-open")) return;
      oprite = [...foaie.parentElement!.children].filter((c) => c !== foaie && !c.hasAttribute("inert"));
      for (const element of oprite) element.setAttribute("inert", "");
      foaie.querySelector<HTMLElement>("[data-inchide]")?.focus();
    };
    // fereastra lărgită: meniul e în antet, foaia nu mai are loc
    const largire = () => {
      if (lat.matches) inchideTot();
      derulare();
    };

    window.addEventListener("scroll", derulare, { passive: true });
    document.addEventListener("click", click);
    document.addEventListener("keydown", tasta);
    document.addEventListener("focusin", focus);
    // `beforetoggle` și `toggle` nu urcă prin arbore
    document.addEventListener("beforetoggle", inainte, true);
    document.addEventListener("toggle", dupa, true);
    lat.addEventListener("change", largire);
    return () => {
      elibereaza();
      window.removeEventListener("scroll", derulare);
      document.removeEventListener("click", click);
      document.removeEventListener("keydown", tasta);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("beforetoggle", inainte, true);
      document.removeEventListener("toggle", dupa, true);
      lat.removeEventListener("change", largire);
    };
  }, []);

  return null;
}
