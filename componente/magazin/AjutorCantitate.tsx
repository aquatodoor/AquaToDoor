/**
 * Încheierea paginilor cu liste: lacul și invitația de a ne întreba, pe toată
 * lățimea și lipit de subsol (marginea de jos o anulează pe a subsolului).
 * `dinCadru`: pagina are marginile din `Continut`, deci secțiunea iese din ele.
 */
import { Peisaj } from "@/componente/magazin/Peisaj";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { cx } from "@/lib/cx";

export function AjutorCantitate({ dict, dinCadru = false, className }: { dict: Dictionar; dinCadru?: boolean; className?: string }) {
  const t = dict.componente.ajutor;
  return (
    <Peisaj
      peisaj="lac"
      titlu={t.titlu}
      text={t.text}
      alt={dict.componente.peisaje.lac}
      buton={{ eticheta: t.buton, href: rute.contact.cale }}
      legatura={{ eticheta: t.produse, href: rute.produse.cale }}
      className={cx(dinCadru ? "mx-[calc(50%-50vw)] -mb-18 sm:-mb-22 lg:-mb-30" : "-mb-12 lg:-mb-20", className)}
    />
  );
}
