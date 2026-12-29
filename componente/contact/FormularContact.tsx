"use client";

/** Mesajul către magazin. Merge și fără JavaScript. */
import Link from "@/componente/magazin/Legatura";
import { useCerereRaportata } from "@/componente/analiza/folosesteCerere";
import { useActionState, useEffect, useRef } from "react";
import { Buton } from "@/componente/ui/Buton";
import { Camp, CampText } from "@/componente/ui/Camp";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { MAXIM_MESAJ } from "@/lib/companii/formular";
import { trimiteMesaj } from "@/lib/contact/actiuni";
import type { CampContact } from "@/lib/contact/formular";

export function FormularContact({ texte }: { texte: Dictionar["contact"]["formular"] }) {
  const [stare, trimite, inLucru] = useActionState(trimiteMesaj, null);
  useCerereRaportata(stare, "contact");
  const gresit = stare && !stare.ok ? stare : null;
  const formular = useRef<HTMLFormElement>(null);
  const reusit = useRef<HTMLParagraphElement>(null);

  // primul câmp greșit primește focusul; după trimitere, confirmarea
  useEffect(() => {
    if (stare?.ok) reusit.current?.focus();
    else if (stare) formular.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [stare]);

  if (stare?.ok) {
    return (
      <p ref={reusit} role="status" tabIndex={-1} className="flex items-start gap-3 rounded-camp bg-fundal-succes px-4 py-4 text-lg font-bold text-succes">
        <Iconita nume="bifa" className="mt-1 size-6 shrink-0" />
        <span className="min-w-0 wrap-anywhere">{texte.reusit.replace("{contact}", () => stare.contact)}</span>
      </p>
    );
  }

  const camp = (nume: CampContact) => {
    const cod = gresit?.erori[nume];
    return { id: `contact-${nume}`, name: nume, defaultValue: gresit?.valori[nume], eroare: cod && texte.erori[cod] };
  };
  const mesaj = gresit?.general ? texte.erori[gresit.general] : gresit && Object.keys(gresit.erori).length ? texte.corecteaza : null;

  return (
    <form ref={formular} action={trimite} className="space-y-4" noValidate>
      <p className="text-sm text-ink-slab">{texte.obligatorii}</p>
      <div className="absolute -left-[999rem]" aria-hidden>
        <input type="text" name="site_web" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Camp eticheta={texte.nume} autoComplete="name" required maxLength={80} {...camp("nume")} />
        <Camp eticheta={texte.contact} autoComplete="on" required maxLength={200} {...camp("contact")} />
      </div>
      <CampText eticheta={texte.mesaj} ajutor={texte.mesajAjutor} required rows={5} maxLength={MAXIM_MESAJ} {...camp("mesaj")} />
      {mesaj && (
        <p role="alert" className="flex items-center gap-2 text-sm font-bold text-eroare">
          <Iconita nume="atentie" className="size-4" />
          {mesaj}
        </p>
      )}
      <Buton type="submit" varianta="principal" marime="mare" incarca={inLucru} textIncarcare={texte.seTrimite} className="w-full">
        {texte.trimite}
      </Buton>
      <p className="text-xs text-ink-slab">
        {texte.date}{" "}
        <Link href={rute.confidentialitate.cale} className="text-primary underline underline-offset-2">
          {texte.politica}
        </Link>
      </p>
    </form>
  );
}
