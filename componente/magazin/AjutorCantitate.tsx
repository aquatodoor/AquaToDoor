/** Încheierea paginilor cu liste: lacul și invitația de a ne întreba. */
import { Peisaj } from "@/componente/magazin/Peisaj";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";

export function AjutorCantitate({ dict, asezare = "plin", className }: { dict: Dictionar; asezare?: "plin" | "panou"; className?: string }) {
  const t = dict.componente.ajutor;
  return (
    <Peisaj
      peisaj="lac"
      asezare={asezare}
      titlu={t.titlu}
      text={t.text}
      alt={dict.componente.peisaje.lac}
      buton={{ eticheta: t.buton, href: rute.contact.cale }}
      legatura={{ eticheta: t.produse, href: rute.produse.cale }}
      className={className}
    />
  );
}
