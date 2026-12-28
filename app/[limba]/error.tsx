"use client";
/** Eroare în afara vitrinei (coș, comandă) sau în antet și subsol. */
import { PaginaEroare } from "@/componente/ui/PaginaEroare";

export default function Eroare({ retry }: { retry: () => void }) {
  return (
    <main className="cadru flex-1 py-6 *:max-w-3xl sm:py-10">
      <PaginaEroare retry={retry} />
    </main>
  );
}
