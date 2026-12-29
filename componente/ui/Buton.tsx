/**
 * Butonul site-ului. `cumpara` (portocaliu) este rezervat cumpărării și
 * ofertelor; restul acțiunilor folosesc `principal`, `secundar` sau `discret`.
 */
import Link from "@/componente/magazin/Legatura";
import type { ButtonHTMLAttributes } from "react";
import { Iconita, type NumeIconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";

// `data-stare="indicat"` arată static starea de indicare, în /design-system
const variante = {
  cumpara: "bg-accent text-ink hover:bg-accent-hover active:bg-accent-apasat data-[stare=indicat]:bg-accent-hover",
  principal:
    "bg-primary text-suprafata hover:bg-primary-hover active:bg-adanc data-[stare=indicat]:bg-primary-hover",
  secundar:
    "border border-ink bg-suprafata text-ink hover:bg-spuma active:bg-apa-lumina data-[stare=indicat]:bg-spuma",
  discret: "text-primary underline decoration-2 underline-offset-8 hover:text-primary-hover active:text-ink",
};

const marimi = {
  mic: "min-h-11 gap-2 px-4 text-sm",
  mediu: "min-h-12 gap-2 px-6 text-base",
  mare: "min-h-14 gap-3 px-8 text-lg",
};

export type VariantaButon = keyof typeof variante;

export type ProprietatiButon = ButtonHTMLAttributes<HTMLButtonElement> & {
  varianta?: VariantaButon;
  marime?: keyof typeof marimi;
  /** Cu `href`, butonul este un link. */
  href?: string;
  iconita?: NumeIconita;
  iconitaDupa?: NumeIconita;
  /** În lucru: rămâne focalizabil, nu reacționează, arată un cerc care se rotește. */
  incarca?: boolean;
  textIncarcare?: string;
};

export function Buton({
  varianta = "principal",
  marime = "mediu",
  href,
  iconita,
  iconitaDupa,
  incarca = false,
  textIncarcare,
  disabled,
  className,
  children,
  onClick,
  type = "button",
  ...rest
}: ProprietatiButon) {
  const clase = cx(
    "inline-flex items-center justify-center rounded-control text-center font-bold transition-transform duration-150 select-none",
    marimi[marime],
    variante[varianta],
    varianta === "discret" && "px-0!",
    disabled
      ? cx("cursor-not-allowed border-transparent! text-ink-dezactivat! no-underline!", varianta !== "discret" && "bg-fundal-dezactivat!")
      : "active:translate-y-px",
    incarca && "cursor-progress",
    className,
  );

  const continut = (
    <>
      {incarca ? <Rotire /> : iconita && <Iconita nume={iconita} />}
      <span>{incarca && textIncarcare ? textIncarcare : children}</span>
      {!incarca && iconitaDupa && <Iconita nume={iconitaDupa} />}
    </>
  );

  if (href && !disabled) {
    return (
      <Link href={href} className={clase}>
        {continut}
      </Link>
    );
  }

  return (
    <button
      {...rest}
      // în lucru nu trimite formularul și nu reacționează; fără funcții create aici,
      // ca butonul să poată fi randat și pe server
      type={incarca ? "button" : type}
      className={clase}
      disabled={disabled}
      aria-busy={incarca || undefined}
      aria-disabled={incarca || undefined}
      onClick={incarca ? undefined : onClick}
    >
      {continut}
    </button>
  );
}

/** Indicatorul de încărcare. */
function Rotire() {
  return <span aria-hidden="true" className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent" />;
}
