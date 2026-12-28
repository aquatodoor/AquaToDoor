import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { claseFonturi } from "@/componente/tema/fonturi";
import { StilTema } from "@/componente/tema/StilTema";
import { FurnizorToast } from "@/componente/ui/Toast";
import { panou } from "@/dictionare/panou";
import { ro } from "@/dictionare/ro";
import { hex } from "@/lib/culoare";
import "../globals.css";

export const metadata: Metadata = {
  title: { default: ro.pagini.panou, template: `%s · ${panou.titlu}` },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: hex("primary"),
};

// panoul citește sesiunea și baza de date la fiecare cerere: are voie să aștepte
export const instant = false;

/** Al doilea layout rădăcină: panoul nu are cod comun cu magazinul. */
export default function LayoutPanou({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro" className={claseFonturi}>
      <StilTema />
      <body className="flex min-h-dvh flex-col antialiased">
        <FurnizorToast texte={{ regiune: panou.comun.mesaje, inchide: panou.comun.inchideMesaj }}>
          <Suspense>{children}</Suspense>
        </FurnizorToast>
      </body>
    </html>
  );
}
