"use client";
/**
 * Selectorul de limbă. Duce la perechea paginii: pentru rutele fixe se știe de la
 * server; pentru cele din date se citește `hreflang` din pagină, iar fără el
 * (pagină netradusă) se merge la prima pagină a celeilalte limbi. Fără redirect
 * după limba browserului.
 */
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useLimba } from "@/componente/magazin/Legatura";
import { rute } from "@/config/rute";
import { site } from "@/config/site";
import { cx } from "@/lib/cx";
import { caleInLimba } from "@/lib/seo/limbi";

const NUME: Record<string, { scurt: string; lung: string }> = {
  ro: { scurt: "RO", lung: "Română" },
  ru: { scurt: "RU", lung: "Русский" },
};

const fixe = new Set<string>(Object.values(rute).map((r) => r.cale).filter((c) => !c.endsWith("]")));

function Legaturi({ cale, className }: { cale: string | null; className?: string }) {
  const limba = useLimba();
  const faraLimba = cale === null ? null : cale.replace(/^\/(ro|ru)(?=\/|$)/, "") || "/";
  const [perechi, setPerechi] = useState<Record<string, string>>({});

  useEffect(() => {
    // metadata poate ajunge după pagină, deci se citește puțin mai târziu
    const citeste = () =>
      setPerechi(
        Object.fromEntries(
          [...document.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')].map((l) => [
            l.hreflang,
            new URL(l.href).pathname,
          ]),
        ),
      );
    citeste();
    const observator = new MutationObserver(citeste);
    observator.observe(document.head, { childList: true });
    return () => observator.disconnect();
  }, [cale]);

  // calea se compune din nou: pe server, româna poate avea prefixul intern /ro
  const spre = (cod: string) =>
    faraLimba !== null && (cod === limba || fixe.has(faraLimba))
      ? caleInLimba(faraLimba, cod)
      : (perechi[cod] ?? caleInLimba("/", cod));

  return (
    <span data-selector-limba className={cx("inline-flex items-center", className)}>
      {site.limbi.active.map((cod) => (
        // link obișnuit: cealaltă limbă are alt <html>, deci pagina se încarcă din nou
        <a
          key={cod}
          href={spre(cod)}
          hrefLang={cod}
          lang={cod}
          aria-current={cod === limba ? "true" : undefined}
          className="inline-grid min-h-11 min-w-11 place-items-center text-sm font-bold underline-offset-4 hover:text-primary aria-[current]:underline aria-[current]:decoration-2"
        >
          <span aria-hidden>{NUME[cod].scurt}</span>
          <span className="sr-only">{NUME[cod].lung}</span>
        </a>
      ))}
    </span>
  );
}

function CuAdresa({ className }: { className?: string }) {
  return <Legaturi cale={usePathname()} className={className} />;
}

export function SelectorLimba({ className }: { className?: string }) {
  if (site.limbi.active.length < 2) return null;
  return (
    <Suspense fallback={<Legaturi cale={null} className={className} />}>
      <CuAdresa className={className} />
    </Suspense>
  );
}
