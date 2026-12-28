import type { Metadata, Viewport } from "next";
import { Antet, BaraJos } from "@/componente/magazin/Antet";
import { Continut } from "@/componente/magazin/Continut";
import { Subsol } from "@/componente/magazin/Subsol";
import { PaginaNegasita } from "@/componente/magazin/PaginaNegasita";
import { claseFonturi } from "@/componente/tema/fonturi";
import { StilTema } from "@/componente/tema/StilTema";
import { ro } from "@/dictionare/ro";
import { hex } from "@/lib/culoare";
import "./globals.css";

export const metadata: Metadata = {
  title: ro.negasit.titlu,
};

export const viewport: Viewport = {
  colorScheme: "light",
  // fără el `env(safe-area-inset-*)` e zero, iar bara de jos ar intra sub marginea telefonului
  viewportFit: "cover",
  themeColor: hex("primary"),
};

/** 404 pentru adrese care nu corespund niciunei rute. Nu moștenește vreun layout. */
export default function NegasitGlobal() {
  return (
    <html lang="ro" className={claseFonturi}>
      <StilTema />
      <body className="flex min-h-dvh flex-col antialiased">
        <Antet dict={ro} />
        <Continut lat>
          <PaginaNegasita dict={ro} />
        </Continut>
        <Subsol dict={ro} />
        <BaraJos dict={ro} />
      </body>
    </html>
  );
}
