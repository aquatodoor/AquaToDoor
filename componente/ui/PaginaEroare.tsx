"use client";
/** Ce vede omul când o pagină nu se poate desena, de exemplu fără baza de date. */
import { Buton } from "@/componente/ui/Buton";
import { useLimba } from "@/componente/magazin/Legatura";
import { eroare, eroareRu } from "@/dictionare/eroare";
import { localizeaza } from "@/lib/seo/limbi";

export function PaginaEroare({
  retry,
  acasa = "/",
  textAcasa,
}: {
  retry: () => void;
  acasa?: string;
  textAcasa?: string;
}) {
  const limba = useLimba();
  const t = limba === "ru" ? eroareRu : eroare;
  return (
    <div role="alert" className="space-y-4">
      <h1 className="text-3xl text-balance sm:text-4xl">{t.titlu}</h1>
      <p className="max-w-prose border-l-4 border-eroare bg-fundal-eroare px-4 py-3">{t.text}</p>
      <div className="flex flex-wrap items-center gap-6">
        <Buton onClick={() => retry()}>{t.reia}</Buton>
        {/* link obișnuit: pagina se cere din nou de la server */}
        <a href={localizeaza(acasa, limba)} className="text-primary underline underline-offset-4 hover:text-primary-hover">
          {textAcasa ?? t.acasa}
        </a>
      </div>
    </div>
  );
}
