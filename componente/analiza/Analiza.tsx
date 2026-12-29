"use client";

/** Pornește și oprește analiza după acord; vizualizările de pagină și clickurile de contact. */
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { opreste, raporteazaCumpararea, tineMinteAtribuirea, trimite, vedePagina, type Cumparare } from "@/lib/analiza/client";
import { useAcord, useStareAcord } from "@/lib/consimtamant";

const CONTACT: [RegExp, string][] = [
  [/^tel:/i, "telefon"],
  [/^viber:|\/\/(chats\.)?viber\.com\//i, "viber"],
  [/\/\/(wa\.me|api\.whatsapp\.com)\//i, "whatsapp"],
  [/^tg:|\/\/t\.me\//i, "telegram"],
  [/^mailto:/i, "email"],
];

export function Analiza() {
  const cale = usePathname();
  const stare = useStareAcord();
  const acord = stare?.alegere?.analiza === true;
  /** `false` numai după ce alegerea a fost citită din browser. */
  const refuzat = stare !== null && !acord;

  useEffect(() => {
    if (refuzat) return opreste();
    if (!acord) return;
    tineMinteAtribuirea();
    vedePagina();
  }, [acord, refuzat, cale]);

  useEffect(() => {
    const laClick = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.("a")?.getAttribute("href");
      const metoda = href && CONTACT.find(([tipar]) => tipar.test(href))?.[1];
      // numai felul legăturii, nu și numărul sau adresa
      if (metoda) trimite("contact_click", { metoda });
    };
    document.addEventListener("click", laClick, true);
    return () => document.removeEventListener("click", laClick, true);
  }, []);

  return null;
}

export function EvenimentCumparare({ cheie, comanda }: { cheie: string; comanda: Cumparare }) {
  const acord = useAcord("analiza");
  useEffect(() => {
    if (acord) raporteazaCumpararea(cheie, comanda);
  }, [acord, cheie, comanda]);
  return null;
}
