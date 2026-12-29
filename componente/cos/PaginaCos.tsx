"use client";

/** Pagina coșului: rândurile într-o parte, cât costă și pasul următor în cealaltă. */
import { useEffect, useRef } from "react";
import { LiniiCos } from "@/componente/cos/LiniiCos";
import { Recomandare } from "@/componente/cos/Recomandare";
import type { TexteCos } from "@/componente/cos/texte";
import { useRanduriCos } from "@/componente/cos/folosesteCos";
import { BaraLivrare } from "@/componente/magazin/BaraLivrare";
import { Buton } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";
import { Incarcare, StareEroare, StareGoala } from "@/componente/ui/Stari";
import { rute } from "@/config/rute";
import { actualizeazaCos, cheieDetalii, useInBrowser } from "@/lib/cos/depozit";
import { formatLei } from "@/lib/preturi/format";

export function PaginaCos({ texte }: { texte: TexteCos }) {
  const inBrowser = useInBrowser();
  const { cos, detalii, randuri, schimba, sterge } = useRanduriCos(texte.linie);
  const titlu = useRef<HTMLHeadingElement>(null);
  const stearsa = useRef(false);
  const t = texte.sertar;
  const date = detalii.date;
  const plin = cos.linii.length > 0;

  const vechi = plin && detalii.stare !== "eroare" && detalii.pentru !== cheieDetalii(cos.linii) && detalii.stare !== "incarcare";
  useEffect(() => {
    if (vechi) void actualizeazaCos();
  }, [vechi]);
  // la intrarea pe pagină, prețurile de acum
  useEffect(() => void actualizeazaCos(), []);

  // butonul de ștergere dispare odată cu rândul: focusul nu rămâne pe nimic
  useEffect(() => {
    if (stearsa.current && document.activeElement === document.body) titlu.current?.focus();
    stearsa.current = false;
  }, [randuri.length]);

  if (!inBrowser) return <Incarcare eticheta={t.seIncarca} />;
  if (!plin) {
    return (
      <StareGoala
        className="rounded-panou bg-suprafata"
        titlu={t.gol.titlu}
        text={detalii.avis.scoase ? t.scoase : t.gol.text}
        actiune={
          <Buton href={rute.produse.cale} iconitaDupa="sageata">
            {t.gol.actiune}
          </Buton>
        }
      />
    );
  }

  const eroare = detalii.stare === "eroare" && (
    <StareEroare
      titlu={t.eroare.titlu}
      text={t.eroare.text}
      actiune={
        <Buton varianta="secundar" marime="mic" iconita="repeta" onClick={() => void actualizeazaCos()}>
          {t.eroare.actiune}
        </Buton>
      }
    />
  );
  if (!date || !randuri.length) return eroare || <Incarcare eticheta={t.seIncarca} />;

  const lei = (bani: number) => `${formatLei(bani)} ${t.moneda}`;
  const avis = [
    detalii.avis.limitate.length ? t.limitat.replace("{nume}", () => detalii.avis.limitate.join(", ")) : null,
    detalii.avis.scoase ? t.scoase : null,
  ].filter(Boolean);
  const prag = date.livrareGratuita ? 0 : date.prag?.suma;
  const zonaPrag = date.livrareGratuita ? null : date.prag?.zona;

  return (
    <div className="space-y-4">
      {eroare}
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
        <section aria-labelledby="cos-produse" className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink pb-3">
            <h2 ref={titlu} id="cos-produse" tabIndex={-1} className="text-2xl">
              {texte.pagina.produse}
            </h2>
            <p className="text-sm font-bold text-primary tabular-nums">
              {texte.pagina.litri.replace("{litri}", String(Math.round(date.litri * 10) / 10).replace(".", ","))}
            </p>
          </div>
          {avis.length > 0 && (
            <p role="status" className="mt-3 rounded-camp bg-fundal-avertizare px-4 py-3 font-bold">
              {avis.join(" ")}
            </p>
          )}
          <LiniiCos
            linii={randuri}
            texte={t}
            laCantitate={schimba}
            laStergere={(id) => {
              stearsa.current = true;
              sterge(id);
            }}
          />
          <Buton href={rute.produse.cale} varianta="discret" marime="mic" iconita="plus" className="mt-4">
            {texte.pagina.continua}
          </Buton>
        </section>

        <aside aria-labelledby="cos-sumar" className="min-w-0 space-y-5 rounded-panou bg-nisip p-5 sm:p-8 lg:sticky lg:top-28">
          <h2 id="cos-sumar" className="text-2xl">
            {texte.pagina.sumar}
          </h2>
          {prag !== undefined && (
            <BaraLivrare
              subtotal={date.produse}
              prag={prag}
              texte={zonaPrag ? { ...t.livrare, pana: `${zonaPrag}: ${t.livrare.pana}` } : t.livrare}
            />
          )}
          <dl aria-busy={detalii.stare === "incarcare"} className="space-y-2 border-t border-ink pt-4 tabular-nums">
            {date.reducere > 0 && (
              <div className="flex justify-between gap-4 text-succes">
                <dt>{t.reducere}</dt>
                <dd className="whitespace-nowrap">−{lei(date.reducere)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt>{t.subtotal}</dt>
              <dd className="whitespace-nowrap">{lei(date.produse)}</dd>
            </div>
            {date.garantii > 0 && (
              <div className="flex justify-between gap-4">
                <dt>{t.garantie}</dt>
                <dd className="whitespace-nowrap">{lei(date.garantii)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4 border-t pt-3">
              <dt className="font-bold">{t.total}</dt>
              <dd data-total className="font-titlu text-3xl whitespace-nowrap">
                {lei(date.total)}
              </dd>
            </div>
          </dl>
          <p className="text-sm">{t.livrareLaComanda}</p>
          <Buton href={rute.comanda.cale} varianta="cumpara" marime="mare" iconitaDupa="sageata" className="w-full px-4! text-base! sm:px-8! sm:text-lg!">
            {t.comanda}
          </Buton>
          {date.recomandare && (
            <div className="space-y-3 border-t pt-4">
              <p className="flex items-center gap-2 text-sm font-bold">
                <Iconita nume="sticla" className="size-4 text-primary" />
                {t.recomandare}
              </p>
              <Recomandare key={date.recomandare.slug} produs={date.recomandare} texte={texte.recomandare} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
