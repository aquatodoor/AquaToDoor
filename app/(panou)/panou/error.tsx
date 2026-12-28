"use client";
/** Eroare înainte de meniu: la citirea sesiunii sau pe pagina de intrare. */
import { PaginaEroare } from "@/componente/ui/PaginaEroare";
import { eroare as t } from "@/dictionare/eroare";

export default function Eroare({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8 sm:py-16">
      <PaginaEroare retry={retry} acasa="/panou" textAcasa={t.panou} />
    </main>
  );
}
