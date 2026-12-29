"use client";

import { useEffect } from "react";
import { trimite } from "@/lib/analiza/client";

/** Răspunsurile deja raportate: pagina ascunsă și rearătată repornește efectele. */
const raportate = new WeakSet<object>();

/** O cerere trimisă cu succes (ofertă pentru firme, mesaj, comandă într-un click). */
export function useCerereRaportata(stare: { ok: boolean } | null, tip: "companie" | "contact" | "comanda_click") {
  useEffect(() => {
    if (stare?.ok && !raportate.has(stare) && trimite("generate_lead", { tip })) raportate.add(stare);
  }, [stare, tip]);
}
