import { Iconita, type NumeIconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";

/**
 * Reducerea, pe o etichetă simplă. Se arată numai pentru o reducere reală.
 * `text` este de forma „−15%”.
 */
export function Reducere({
  text,
  descriere,
  className,
}: {
  text: string;
  /** Ce citește cititorul de ecran, de exemplu „Reducere 15%”. */
  descriere: string;
  className?: string;
}) {
  return (
    <span className={cx("inline-block rounded-camp bg-accent px-3 py-1 text-sm font-bold text-ink tabular-nums", className)}>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{descriere}</span>
    </span>
  );
}

const tonuri = {
  succes: "bg-fundal-succes text-succes",
  atentie: "bg-fundal-avertizare text-avertizare",
  eroare: "bg-fundal-eroare text-eroare",
  neutru: "bg-fundal-adanc text-ink",
  oferta: "bg-accent text-ink",
};

/** Etichetă mică pe un rând: stare, economie, avertizare. */
export function Eticheta({
  ton = "neutru",
  iconita,
  className,
  children,
}: {
  ton?: keyof typeof tonuri;
  iconita?: NumeIconita;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-2 rounded-camp px-3 py-1 text-sm font-bold",
        tonuri[ton],
        className,
      )}
    >
      {iconita && <Iconita nume={iconita} className="size-4" />}
      {children}
    </span>
  );
}

/** Singurul mesaj de la un produs epuizat, în locul cantității și al butonului. */
export function Epuizat({ text }: { text: string }) {
  return (
    <p className="flex min-h-12 items-center justify-center gap-2 rounded-control bg-fundal-adanc px-4 text-sm font-bold text-ink-slab">
      <Iconita nume="minus" className="size-4" />
      {text}
    </p>
  );
}

/** Numai starea stocului; numărul de bucăți nu se afișează. */
export function Disponibilitate({ inStoc, text }: { inStoc: boolean; text: string }) {
  return (
    <p className={cx("flex items-center gap-2 text-sm font-bold", inStoc ? "text-succes" : "text-ink-slab")}>
      <Iconita nume={inStoc ? "bifa" : "minus"} className="size-4" />
      {text}
    </p>
  );
}
