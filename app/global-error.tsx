"use client";
/** Ultima plasă: erori din layout-urile rădăcină. Își aduce singură documentul, culorile și fonturile. */
import { claseFonturi } from "@/componente/tema/fonturi";
import { StilTema } from "@/componente/tema/StilTema";
import { PaginaEroare } from "@/componente/ui/PaginaEroare";
import { eroare as t } from "@/dictionare/eroare";
import "./globals.css";

export default function EroareGlobala({ retry }: { retry: () => void }) {
  return (
    <html lang="ro" className={claseFonturi}>
      <StilTema />
      <body className="flex min-h-dvh flex-col antialiased">
        <title>{t.titlu}</title>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8 sm:py-16">
          <PaginaEroare retry={retry} />
        </main>
      </body>
    </html>
  );
}
