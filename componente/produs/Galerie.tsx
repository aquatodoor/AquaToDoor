"use client";

/**
 * Fotografiile produsului într-o fâșie care se trage cu degetul; miniaturile
 * sunt linkuri spre ele, deci merg și fără JavaScript.
 */
import { useRef, useState } from "react";
import { cx } from "@/lib/cx";

export function Galerie({
  imagini,
  eticheta,
  fotografia,
}: {
  imagini: { cheie: string; mare: React.ReactNode; mica: React.ReactNode }[];
  eticheta: string;
  /** Conține `{n}` și `{total}`. */
  fotografia: string;
}) {
  const fasie = useRef<HTMLUListElement>(null);
  const [curenta, setCurenta] = useState(0);
  const nume = (i: number) => fotografia.replace("{n}", String(i + 1)).replace("{total}", String(imagini.length));

  return (
    <div role="group" aria-label={eticheta} className="space-y-3">
      <ul
        ref={fasie}
        onScroll={(e) => setCurenta(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        // fâșia care se derulează trebuie să primească focusul de la tastatură
        tabIndex={imagini.length > 1 ? 0 : undefined}
        className="flex aspect-4/5 w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain bg-spuma [scrollbar-width:none] sm:rounded-panou"
      >
        {imagini.map((imagine, i) => (
          <li key={imagine.cheie} id={`foto-${i + 1}`} className="h-full w-full shrink-0 snap-center [&>img]:size-full [&>img]:object-cover">
            {imagine.mare}
          </li>
        ))}
      </ul>
      {imagini.length > 1 && (
        <ul className="flex flex-wrap gap-2 px-4 sm:px-0">
          {imagini.map((imagine, i) => (
            <li key={imagine.cheie}>
              <a
                href={`#foto-${i + 1}`}
                aria-label={nume(i)}
                aria-current={i === curenta || undefined}
                onClick={(e) => {
                  e.preventDefault();
                  const lista = fasie.current!;
                  const lin = !matchMedia("(prefers-reduced-motion: reduce)").matches;
                  lista.scrollTo({ left: i * lista.clientWidth, behavior: lin ? "smooth" : "auto" });
                  setCurenta(i);
                }}
                className={cx(
                  "block aspect-4/5 w-16 overflow-hidden rounded-camp border-2 bg-spuma sm:w-20 [&>img]:size-full [&>img]:object-cover",
                  i === curenta ? "border-ink" : "border-transparent hover:border-linie-camp",
                )}
              >
                {imagine.mica}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
