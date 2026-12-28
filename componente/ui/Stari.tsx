/** Stările fără conținut: gol, eroare și încărcare. */
import Image from "next/image";
import { fotografii } from "@/componente/grafica/fotografii";
import { Iconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";

export function StareGoala({
  titlu,
  text,
  actiune,
  className,
}: {
  titlu: string;
  text: string;
  actiune?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("space-y-4 px-4 py-8 text-center", className)}>
      {/* fondul fotografiei se pierde în cel al stării: rămâne doar paharul */}
      <Image src={fotografii.paharGol} alt="" sizes="7rem" className="mx-auto size-28 rounded-full" />
      <p className="font-titlu text-2xl text-balance">{titlu}</p>
      <p className="mx-auto max-w-sm text-ink-slab">{text}</p>
      {actiune && <div className="pt-2">{actiune}</div>}
    </div>
  );
}

export function StareEroare({
  titlu,
  text,
  actiune,
  className,
}: {
  titlu: string;
  text: string;
  actiune?: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="alert" className={cx("flex gap-4 rounded-card bg-fundal-eroare p-6", className)}>
      <Iconita nume="atentie" className="mt-1 size-6 text-eroare" />
      <div className="space-y-2">
        <p className="font-bold text-eroare">{titlu}</p>
        <p className="text-ink">{text}</p>
        {actiune && <div className="pt-2">{actiune}</div>}
      </div>
    </div>
  );
}

/** Bloc de așteptare peste care trece un reflex, ca lumina prin apă. */
export function Schelet({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cx("relative block overflow-hidden rounded-camp bg-fundal-adanc", className)}>
      <span className="absolute inset-0 animate-reflex bg-linear-to-r from-transparent via-suprafata to-transparent" />
    </span>
  );
}

export function Incarcare({ eticheta, className }: { eticheta: string; className?: string }) {
  return (
    <div role="status" className={cx("space-y-4 py-4", className)}>
      <span className="sr-only">{eticheta}</span>
      <Schelet className="h-6 w-2/3" />
      <Schelet className="h-4 w-full" />
      <Schelet className="h-4 w-5/6" />
    </div>
  );
}
