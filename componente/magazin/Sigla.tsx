/**
 * Semnul brandului, într-un singur loc. Cât timp nu există logo și nume, e
 * domeniul scris cu literele titlurilor. Logo-ul real se pune aici și apare în
 * antet, în meniu și în subsol.
 */
import Link from "@/componente/magazin/Legatura";
import { rute } from "@/config/rute";
import { site } from "@/config/site";
import type { Dictionar } from "@/dictionare/ro";
import { completat } from "@/lib/contacte";
import { cx } from "@/lib/cx";

function Semn() {
  const nume = completat(site.brand.nume);
  if (nume) return <span>{nume}</span>;
  const punct = site.domeniu.principal.lastIndexOf(".");
  return (
    <span>
      {site.domeniu.principal.slice(0, punct)}
      <span className="text-primary">{site.domeniu.principal.slice(punct)}</span>
    </span>
  );
}

export function LegaturaAcasa({ dict, className }: { dict: Dictionar; className?: string }) {
  return (
    <Link
      href={rute.acasa.cale}
      data-nav
      className={cx("inline-flex min-h-11 min-w-0 items-center font-titlu text-xl font-medium tracking-tight wrap-anywhere", className)}
    >
      <Semn />
      <span className="sr-only">: {dict.comun.paginaPrincipala}</span>
    </Link>
  );
}
