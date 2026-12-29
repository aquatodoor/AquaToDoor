import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { limba } from "next/root-params";
import { Suspense } from "react";
import { LimbaProvider } from "@/componente/magazin/Legatura";
import { Analiza } from "@/componente/analiza/Analiza";
import { BannerConsimtamant } from "@/componente/legal/Consimtamant";
import { claseFonturi } from "@/componente/tema/fonturi";
import { StilTema } from "@/componente/tema/StilTema";
import { rute } from "@/config/rute";
import { site } from "@/config/site";
import { esteLimbaActiva, getDictionar } from "@/dictionare";
import { hex } from "@/lib/culoare";
import { imaginiSociale } from "@/lib/seo/metadata";
import "../globals.css";

const comune: Metadata = {
  metadataBase: new URL(`https://${site.domeniu.principal}`),
  // Search Console: eticheta apare numai cu un token real în mediu
  ...(process.env.GOOGLE_SITE_VERIFICATION && { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }),
};

export async function generateMetadata(): Promise<Metadata> {
  // paginile fără imagine proprie o folosesc pe a paginii principale
  return { ...comune, ...imaginiSociale("acasa", (await getDictionar()).pagini.acasa) };
}

export const viewport: Viewport = {
  colorScheme: "light",
  // fără el `env(safe-area-inset-*)` e zero, iar bara de jos ar intra sub marginea telefonului
  viewportFit: "cover",
  themeColor: hex("primary"),
};

export function generateStaticParams() {
  return site.limbi.active.map((cod) => ({ limba: cod }));
}

export default async function LayoutMagazin({ children }: LayoutProps<"/[limba]">) {
  const cod = await limba();
  // Proxy trimite aici numai limbi active; verificarea acoperă adresele
  // de sub /api sau /panou care nu au rută proprie.
  if (!esteLimbaActiva(cod)) notFound();

  const dict = await getDictionar();

  return (
    <html lang={cod} className={claseFonturi}>
      <StilTema />
      <body className="flex min-h-dvh flex-col antialiased">
        <LimbaProvider limba={cod}>
        {children}
        <BannerConsimtamant texte={dict.consimtamant} catre={rute.cookies.cale} />
        {/* adresa curentă nu e cunoscută la prerandarea paginilor cu parametri */}
        <Suspense>
          <Analiza />
        </Suspense>
        </LimbaProvider>
      </body>
    </html>
  );
}
