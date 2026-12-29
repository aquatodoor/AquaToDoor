"use client";

/** Cererea de ofertă. Merge și fără JavaScript. */
import Link from "@/componente/magazin/Legatura";
import { useCerereRaportata } from "@/componente/analiza/folosesteCerere";
import { useActionState, useEffect, useRef } from "react";
import { Buton } from "@/componente/ui/Buton";
import { Camp, CampText } from "@/componente/ui/Camp";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { cereOferta } from "@/lib/companii/actiuni";
import { MAXIM_MESAJ, type CampOferta } from "@/lib/companii/formular";

export type TexteFormularOferta = Dictionar["firme"]["formular"];

export function FormularOferta({ texte }: { texte: TexteFormularOferta }) {
  const [stare, trimite, inLucru] = useActionState(cereOferta, null);
  useCerereRaportata(stare, "companie");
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
        {texte.reusit.replace("{telefon}", () => stare.telefon)}
      </p>
    );
  }

  const camp = (nume: CampOferta) => {
    const cod = gresit?.erori[nume];
    return { id: `oferta-${nume}`, name: nume, defaultValue: gresit?.valori[nume], eroare: cod && texte.erori[cod] };
  };
  const mesaj = gresit?.general ? texte.erori[gresit.general] : gresit && Object.keys(gresit.erori).length ? texte.corecteaza : null;

  return (
    <form ref={formular} action={trimite} className="space-y-4" noValidate>
      <p className="text-sm text-ink-slab">{texte.obligatorii}</p>
      <div className="absolute -left-[999rem]" aria-hidden>
        <input type="text" name="site_web" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
        <Camp eticheta={texte.companie} autoComplete="organization" required maxLength={150} {...camp("companie")} />
        <Camp eticheta={texte.idno} ajutor={texte.idnoAjutor} inputMode="numeric" maxLength={20} {...camp("idno")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Camp eticheta={texte.persoana} autoComplete="name" required maxLength={80} {...camp("persoana")} />
        <Camp eticheta={texte.telefon} type="tel" autoComplete="tel" required maxLength={30} {...camp("telefon")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
        <Camp eticheta={texte.email} type="email" autoComplete="email" maxLength={200} {...camp("email")} />
        <Camp eticheta={texte.angajati} inputMode="numeric" maxLength={6} {...camp("angajati")} />
      </div>
      <CampText eticheta={texte.mesaj} ajutor={texte.mesajAjutor} maxLength={MAXIM_MESAJ} {...camp("mesaj")} />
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
