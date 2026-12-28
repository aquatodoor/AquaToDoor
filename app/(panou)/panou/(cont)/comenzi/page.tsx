import type { Metadata } from "next";
import Link from "next/link";
import { AntetPagina, Interzis } from "@/componente/panou/Pagina";
import { Buton } from "@/componente/ui/Buton";
import { Eticheta } from "@/componente/ui/Etichete";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { listaComenzi, stariComanda } from "@/lib/date/comenzi";
import { cx } from "@/lib/cx";
import { formatLei } from "@/lib/preturi/format";
import { are, drept } from "@/lib/roluri";
import { formatData, formatDataOra } from "@/lib/timp";

export const instant = false;
export const metadata: Metadata = { title: t.sectiuni.comenzi };

export default async function PaginaComenzi({ searchParams }: PageProps<"/panou/comenzi">) {
  const utilizator = await cereUtilizator();
  if (!are(utilizator.rol, drept.vanzare)) return <Interzis />;
  const { stare } = await searchParams;
  const aleasa = stariComanda.find((s) => s === stare);
  const comenzi = await listaComenzi(aleasa);

  const filtru = (text: string, cale: string, activ: boolean) => (
    <li key={cale}>
      <Link
        href={cale}
        aria-current={activ ? "page" : undefined}
        className={cx(
          "inline-flex min-h-11 items-center rounded-control border px-4 text-sm font-bold",
          activ ? "border-ink bg-ink text-suprafata" : "bg-suprafata hover:bg-spuma",
        )}
      >
        {text}
      </Link>
    </li>
  );

  return (
    <>
      <AntetPagina
        titlu={t.sectiuni.comenzi}
        descriere={t.descrieri.comenzi}
        actiuni={
          <Buton href="/panou/comenzi/nou" marime="mic" iconita="plus">
            {t.comenzi.noua}
          </Buton>
        }
      />
      <ul className="mb-4 flex flex-wrap gap-2">
        {filtru(t.comenzi.toate, "/panou/comenzi", !aleasa)}
        {stariComanda.map((s) => filtru(t.comenzi.stari[s], `/panou/comenzi?stare=${s}`, aleasa === s))}
      </ul>
      {comenzi.length ? (
        <ul className="divide-y overflow-hidden rounded-card border bg-suprafata">
          {comenzi.map((c) => (
            <li key={c.id}>
              <Link href={`/panou/comenzi/${c.id}`} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 p-4 hover:bg-fundal">
                <span className="min-w-0 space-y-1">
                  <span className="block font-bold wrap-break-word">{`${t.comenzi.numar.replace("{n}", String(c.numar))} · ${c.nume}`}</span>
                  <span className="block text-sm text-ink-slab">{`${c.telefon} · ${formatDataOra(c.creatLa)}`}</span>
                  <span className="block text-sm text-ink-slab">{`${t.comenzi.livrare}: ${formatData(c.livrareData)}, ${c.livrareInterval} · ${c.zona}`}</span>
                </span>
                <span className="flex flex-col items-start gap-2 sm:items-end">
                  <span className="font-bold tabular-nums">{`${formatLei(c.total)} ${t.comun.moneda}`}</span>
                  <span className="flex flex-wrap gap-2">
                    <Eticheta ton={c.stare === "NOUA" ? "atentie" : c.stare === "LIVRATA" ? "succes" : "neutru"}>{t.comenzi.stari[c.stare]}</Eticheta>
                    {c.esteTest && <Eticheta ton="atentie">{t.comun.test}</Eticheta>}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-card border bg-suprafata p-6 text-ink-slab">{t.comenzi.niciuna}</p>
      )}
    </>
  );
}
