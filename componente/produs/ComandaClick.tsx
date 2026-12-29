"use client";

/** Formularul „Comandă într-un click”. Merge și fără JavaScript. */
import Link, { useLimba } from "@/componente/magazin/Legatura";
import { useCerereRaportata } from "@/componente/analiza/folosesteCerere";
import { useActionState } from "react";
import { Buton } from "@/componente/ui/Buton";
import { Camp } from "@/componente/ui/Camp";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { comandaIntrUnClick } from "@/lib/produs/actiuni";

export type TexteCerere = Omit<Dictionar["produs"]["rapida"], "mesaj" | "erori">;

export function ComandaClick({ slug, cantitate, texte }: { slug: string; cantitate: number; texte: TexteCerere }) {
  const [stare, trimite, inLucru] = useActionState(comandaIntrUnClick, null);
  useCerereRaportata(stare, "comanda_click");
  const gresit = stare && !stare.ok ? stare : null;

  const limba = useLimba();
  return (
    <details open={stare ? true : undefined} className="group rounded-card border bg-suprafata">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 font-bold [&::-webkit-details-marker]:hidden">
        <Iconita nume="telefon" className="size-5 text-primary" />
        <span className="flex-1">{texte.titlu}</span>
        <Iconita nume="plus" className="size-4 transition-transform group-open:rotate-45" />
      </summary>
      <div className="space-y-4 border-t px-4 py-4">
        {stare?.ok ? (
          <p role="status" className="flex items-start gap-3 rounded-camp bg-fundal-succes px-4 py-3 font-bold text-succes">
            <Iconita nume="bifa" className="mt-1 size-5 shrink-0" />
            {texte.reusit.replace("{telefon}", () => stare.telefon)}
          </p>
        ) : (
          <form action={trimite} className="space-y-4" noValidate>
            <p className="text-sm text-ink-slab">
              {texte.text} <span className="whitespace-nowrap font-bold text-ink">{texte.cerere.replace("{n}", String(cantitate))}</span>
            </p>
            <input type="hidden" name="slug" value={slug} />
            <input type="hidden" name="limba" value={limba} />
            <input type="hidden" name="cantitate" value={cantitate} />
            <div className="absolute -left-[999rem]" aria-hidden>
              <input type="text" name="site_web" tabIndex={-1} autoComplete="off" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Camp eticheta={texte.nume} name="nume" autoComplete="name" required maxLength={80} defaultValue={gresit?.valori.nume} eroare={gresit?.erori.nume} />
              <Camp
                eticheta={texte.telefon}
                name="telefon"
                type="tel"
                autoComplete="tel"
                required
                maxLength={20}
                defaultValue={gresit?.valori.telefon}
                eroare={gresit?.erori.telefon}
              />
            </div>
            {gresit?.erori.general && (
              <p role="alert" className="flex items-center gap-2 text-sm font-bold text-eroare">
                <Iconita nume="atentie" className="size-4" />
                {gresit.erori.general}
              </p>
            )}
            <Buton type="submit" varianta="principal" incarca={inLucru} textIncarcare={texte.seTrimite} className="w-full">
              {texte.trimite}
            </Buton>
            <p className="text-xs text-ink-slab">
              {texte.date}{" "}
              <Link href={rute.confidentialitate.cale} className="text-primary underline underline-offset-2">
                {texte.politica}
              </Link>
            </p>
          </form>
        )}
      </div>
    </details>
  );
}
