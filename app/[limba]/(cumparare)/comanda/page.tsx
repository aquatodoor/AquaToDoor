import type { Metadata } from "next";
import { FormularComanda } from "@/componente/comanda/FormularComanda";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { listaZone } from "@/lib/date/in-limba";
import { contacte } from "@/lib/contacte";
import { emailConfigurat } from "@/lib/email/configurat";
import { metadataRuta } from "@/lib/seo/metadata";

export const generateMetadata = (): Promise<Metadata> => metadataRuta("comanda");

export default async function PaginaComanda() {
  const [dict, zone] = await Promise.all([getDictionar(), listaZone()]);
  const t = dict.comanda;
  const c = dict.componente;
  const { telefon } = contacte();

  return (
    <div data-lat className="space-y-8">
      <div className="space-y-3">
        <Breadcrumb
          {...urmaDe(dict, { nume: dict.navigare.cos, href: rute.cos.cale }, { nume: dict.pagini.comanda })}
          structurat={false}
        />
        <h1 className="text-4xl">{dict.pagini.comanda}</h1>
        <p className="max-w-2xl">{t.introducere}</p>
        {telefon && (
          <p>
            <a href={telefon.href} className="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
              {telefon.text}
            </a>
          </p>
        )}
      </div>
      <noscript>
        <p className="rounded-camp bg-fundal-avertizare px-4 py-3 font-bold">{t.faraScript}</p>
      </noscript>
      <FormularComanda
        emailActiv={emailConfigurat()}
        // numai ce cere formularul; costurile vin cu totalul, de la server
        zone={zone.map(({ nume, localitati, intervale }) => ({
          nume,
          localitati,
          intervale: intervale.map(({ zile, deLa, panaLa }) => ({ zile, deLa, panaLa })),
        }))}
        texte={{
          comanda: t,
          cos: { gol: c.sertar.gol, eroare: c.sertar.eroare, seIncarca: c.sertar.seIncarca },
          livrare: { ...c.livrare, moneda: c.moneda },
          fotografie: dict.cos.fotografie,
          litru: c.card.litru,
          bucati: c.card.bucati,
          moneda: c.moneda,
        }}
      />
    </div>
  );
}
