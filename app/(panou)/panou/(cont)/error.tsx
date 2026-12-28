"use client";
/** Eroare într-o secțiune a panoului: meniul rămâne. */
import { PaginaEroare } from "@/componente/ui/PaginaEroare";
import { eroare as t } from "@/dictionare/eroare";

export default function Eroare({ retry }: { retry: () => void }) {
  return <PaginaEroare retry={retry} acasa="/panou" textAcasa={t.panou} />;
}
