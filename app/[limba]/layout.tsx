import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { limba } from "next/root-params";
import { claseFonturi } from "@/componente/tema/fonturi";
import { StilTema } from "@/componente/tema/StilTema";
import { site } from "@/config/site";
import { esteLimbaActiva } from "@/dictionare";
import { ro } from "@/dictionare/ro";
import { hex } from "@/lib/culoare";
import { imaginiSociale } from "@/lib/seo/metadata";
import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(`https://${site.domeniu.principal}`),
  // paginile fără imagine proprie o folosesc pe a paginii principale
  ...imaginiSociale("acasa", ro.pagini.acasa),
};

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

  return (
    <html lang={cod} className={claseFonturi}>
      <StilTema />
      <body className="flex min-h-dvh flex-col antialiased">{children}</body>
    </html>
  );
}
