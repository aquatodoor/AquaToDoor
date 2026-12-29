/**
 * Sigla magazinului, într-un singur loc: antet, meniu, subsol. Desenul stă în
 * config/sigla.ts și se servește ca /sigla.svg, deci se descarcă o singură dată
 * și poate fi citit de căutarea de imagini, cu numele brandului ca text.
 */
import Link from "@/componente/magazin/Legatura";
import { rute } from "@/config/rute";
import { cadre, siglaSvg } from "@/config/sigla";
import type { Dictionar } from "@/dictionare/ro";
import { cx } from "@/lib/cx";
import { amprentaText } from "@/lib/culoare";
import { numeSite } from "@/lib/seo/nume";

/** O siglă schimbată are altă adresă, ca browserele să nu o păstreze pe cea veche. */
const adresa = `/sigla.svg?v=${amprentaText(siglaSvg())}`;

export function LegaturaAcasa({ dict, className }: { dict: Dictionar; className?: string }) {
  const { latime, inaltime } = cadre.intreaga;
  return (
    <Link href={rute.acasa.cale} data-nav className={cx("inline-flex min-h-11 shrink-0 items-center", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- un SVG nu trece prin optimizare */}
      <img
        src={adresa}
        alt={numeSite()}
        width={Math.round(latime / 20)}
        height={Math.round(inaltime / 20)}
        className="h-(--sigla,1.75rem) w-auto xl:h-(--sigla,2.125rem)"
      />
      <span className="sr-only">: {dict.comun.paginaPrincipala}</span>
    </Link>
  );
}
