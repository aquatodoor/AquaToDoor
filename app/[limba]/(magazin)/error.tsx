"use client";
/** Eroare într-o pagină a vitrinei: antetul și subsolul rămân. */
import { PaginaEroare } from "@/componente/ui/PaginaEroare";

export default function Eroare({ retry }: { retry: () => void }) {
  return <PaginaEroare retry={retry} />;
}
