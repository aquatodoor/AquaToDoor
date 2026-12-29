"use client";

/**
 * Harta punctului de lucru. Până la apăsare nu se cere nimic de la alt site: în
 * locul ei stau cercurile unei picături în jurul punctului. Serviciul e trecut
 * în Content-Security-Policy (next.config.ts).
 */
import { useState, useSyncExternalStore } from "react";
import { Buton } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";

const fara = () => () => {};

export function Harta({
  lat,
  lon,
  texte,
}: {
  lat: number;
  lon: number;
  texte: { harta: string; hartaNota: string; hartaTitlu: string };
}) {
  const [deschisa, setDeschisa] = useState(false);
  // fără JavaScript butonul nu ar face nimic; rămâne legătura de lângă hartă
  const cuScript = useSyncExternalStore(fara, () => true, () => false);
  const cadru = [lon - 0.006, lat - 0.003, lon + 0.006, lat + 0.003].map((n) => n.toFixed(5)).join(",");

  return (
    <div className="relative aspect-square overflow-hidden rounded-panou border bg-suprafata sm:aspect-16/10">
      {deschisa ? (
        <iframe
          ref={(element) => element?.focus()}
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${cadru}&layer=mapnik&marker=${lat},${lon}`}
          title={texte.hartaTitlu}
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          className="absolute inset-0 size-full"
        />
      ) : (
        <>
          <div aria-hidden className="absolute inset-0">
            {[5, 11, 18, 26, 36, 48].map((latime) => (
              <span
                key={latime}
                className="absolute top-[30%] left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border border-linie-piatra"
                style={{ width: `${latime}rem`, height: `${latime * 0.45}rem` }}
              />
            ))}
          </div>
          <Iconita nume="loc" className="absolute top-[30%] left-1/2 size-10 -translate-x-1/2 -translate-y-[85%] text-primary" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-5 text-center">
            {cuScript && (
              <Buton varianta="principal" onClick={() => setDeschisa(true)}>
                {texte.harta}
              </Buton>
            )}
            <p className="max-w-xs rounded-camp bg-suprafata px-2 text-sm text-ink-slab">{texte.hartaNota}</p>
          </div>
        </>
      )}
    </div>
  );
}
