import Link from "next/link";
import { AntetPagina, Caseta } from "@/componente/panou/Pagina";
import { Buton } from "@/componente/ui/Buton";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { privire } from "@/lib/date/privire";
import { are, drept } from "@/lib/roluri";

export const instant = false;

export default async function PriviredeAnsamblu() {
  const utilizator = await cereUtilizator();
  const p = await privire();
  const vinde = are(utilizator.rol, drept.vanzare);

  const cifre = [
    ...(vinde
      ? [
          { text: t.privire.comenziNoi, n: p.comenziNoi, cale: "/panou/comenzi?stare=NOUA" },
          { text: t.privire.cereriNoi, n: p.cereriNoi, cale: "/panou/cereri-oferta" },
          { text: t.privire.mesajeNoi, n: p.mesajeNoi, cale: "/panou/mesaje" },
        ]
      : []),
    { text: t.privire.oferteActive, n: p.oferteActive, cale: "/panou/oferte" },
  ];

  return (
    <>
      <AntetPagina titlu={t.privire.salut.replace("{nume}", () => utilizator.nume)} />
      <div className="space-y-5">
        {p.areDateTest && <p className="rounded-camp bg-fundal-avertizare px-4 py-3">{t.privire.dateTest}</p>}
        <ul className="divide-y overflow-hidden rounded-card border bg-suprafata">
          {cifre.map((c) => (
            <li key={c.text}>
              <Link href={c.cale} className="flex min-h-14 items-center justify-between gap-4 px-4 hover:bg-fundal sm:px-6">
                <span>{c.text}</span>
                <span className="text-xl font-bold tabular-nums">{c.n}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Caseta titlu={t.privire.stocMic}>
          {p.stocMic.length ? (
            <ul className="divide-y">
              {p.stocMic.map((produs) => (
                <li key={produs.id}>
                  <Link href={`/panou/produse/${produs.id}`} className="flex min-h-11 items-center justify-between gap-4 py-2 hover:text-primary">
                    <span className="min-w-0 wrap-break-word">{produs.nume}</span>
                    <span className="shrink-0 font-bold tabular-nums">{`${produs.stoc} ${t.produs.inStoc}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-slab">{t.privire.niciunStocMic}</p>
          )}
        </Caseta>
        {utilizator.rol !== "EDITOR" && (
          <Caseta titlu={t.privire.scurtaturi}>
            <div className="flex flex-wrap gap-3">
              {are(utilizator.rol, drept.preturi) && (
                <>
                  <Buton href="/panou/produse/nou" marime="mic" iconita="plus">
                    {t.privire.produsNou}
                  </Buton>
                  <Buton href="/panou/oferte/nou" marime="mic" varianta="secundar" iconita="plus">
                    {t.privire.ofertaNoua}
                  </Buton>
                </>
              )}
              <Buton href="/panou/comenzi/nou" marime="mic" varianta="secundar" iconita="plus">
                {t.privire.comandaNoua}
              </Buton>
            </div>
          </Caseta>
        )}
      </div>
    </>
  );
}
