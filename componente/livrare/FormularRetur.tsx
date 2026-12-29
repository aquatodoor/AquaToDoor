"use client";

/** Cererea de retur. Merge și fără JavaScript. */
import Link from "@/componente/magazin/Legatura";
import { useActionState, useEffect, useRef } from "react";
import { Buton } from "@/componente/ui/Buton";
import { Camp, CampText, Comutator } from "@/componente/ui/Camp";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { MAXIM_MESAJ } from "@/lib/companii/formular";
import { cereRetur } from "@/lib/retur/actiuni";
import { tipuriRetur, type CampRetur } from "@/lib/retur/formular";

export type TexteFormularRetur = Dictionar["livrare"]["formular"];

export function FormularRetur({ texte }: { texte: TexteFormularRetur }) {
  const [stare, trimite, inLucru] = useActionState(cereRetur, null);
  const gresit = stare && !stare.ok ? stare : null;
  const formular = useRef<HTMLFormElement>(null);
  const reusit = useRef<HTMLDivElement>(null);

  // primul câmp greșit primește focusul; după trimitere, confirmarea
  useEffect(() => {
    if (stare?.ok) reusit.current?.focus();
    else if (stare) formular.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [stare]);

  if (stare?.ok) {
    return (
      <div ref={reusit} role="status" tabIndex={-1} className="flex items-start gap-3 rounded-camp bg-fundal-succes px-4 py-4 text-succes">
        <Iconita nume="bifa" className="mt-1 size-6 shrink-0" />
        <div>
          <p className="text-lg font-bold">{texte.reusit.replace("{numar}", String(stare.numar))}</p>
          <p className="wrap-anywhere">{stare.confirmare ? texte.confirmare.replace("{email}", () => stare.email) : texte.faraConfirmare}</p>
        </div>
      </div>
    );
  }

  const camp = (nume: CampRetur) => {
    const cod = gresit?.erori[nume];
    return { id: `retur-${nume}`, name: nume, defaultValue: gresit?.valori[nume], eroare: cod && texte.erori[cod] };
  };
  const mesaj = gresit?.general ? texte.erori[gresit.general] : gresit && Object.keys(gresit.erori).length ? texte.corecteaza : null;

  return (
    <form ref={formular} action={trimite} className="space-y-4" noValidate>
      <p className="text-sm text-ink-slab">{texte.obligatorii}</p>
      <div className="absolute -left-[999rem]" aria-hidden>
        <input type="text" name="site_web" tabIndex={-1} autoComplete="off" />
      </div>
      {/* React golește formularul după trimitere: cheia păstrează alegerea */}
      <Comutator
        key={gresit?.valori.tip ?? ""}
        legenda={texte.tip}
        nume="tip"
        implicit={gresit?.valori.tip || "revocare"}
        optiuni={tipuriRetur.map((valoare) => ({ valoare, eticheta: texte.tipuri[valoare] }))}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Camp eticheta={texte.comanda} inputMode="numeric" required maxLength={20} {...camp("comanda")} />
        <Camp eticheta={texte.telefon} type="tel" autoComplete="tel" required maxLength={30} {...camp("telefon")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Camp eticheta={texte.nume} autoComplete="name" required maxLength={80} {...camp("nume")} />
        <Camp eticheta={texte.email} ajutor={texte.emailAjutor} type="email" autoComplete="email" required maxLength={200} {...camp("email")} />
      </div>
      <CampText eticheta={texte.produse} ajutor={texte.produseAjutor} rows={2} required maxLength={MAXIM_MESAJ} {...camp("produse")} />
      <CampText eticheta={texte.motiv} ajutor={texte.motivAjutor} rows={3} maxLength={MAXIM_MESAJ} {...camp("motiv")} />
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
