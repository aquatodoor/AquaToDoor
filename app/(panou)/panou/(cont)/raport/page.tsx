import Link from "next/link";
import { AntetPagina, Caseta, Interzis } from "@/componente/panou/Pagina";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { cx } from "@/lib/cx";
import { raportVanzari } from "@/lib/date/raport";
import { formatLei } from "@/lib/preturi/format";
import { are, drept } from "@/lib/roluri";

export const instant = false;

const PERIOADE = [7, 30, 90, 0];

export default async function Raport({ searchParams }: PageProps<"/panou/raport">) {
  const utilizator = await cereUtilizator();
  if (!are(utilizator.rol, drept.vanzare)) return <Interzis />;

  const q = await searchParams;
  const zile = PERIOADE.find((z) => String(z) === q.zile) ?? 30;
  const cuTeste = q.teste === "1";
  const r = await raportVanzari({ zile, cuTeste });
  const text = t.raport;
  const lei = (bani: number) => `${formatLei(bani)} ${text.moneda}`;

  const alegere = (activ: boolean, href: string, eticheta: string) => (
    <Link
      key={eticheta}
      href={href}
      aria-current={activ ? "true" : undefined}
      className={cx("inline-flex min-h-11 items-center rounded-control border px-4 text-sm font-bold", activ ? "border-primary bg-spuma" : "bg-suprafata")}
    >
      {eticheta}
    </Link>
  );
  const adresa = (z: number, teste: boolean) => `/panou/raport?zile=${z}${teste ? "&teste=1" : ""}`;

  return (
    <>
      <AntetPagina titlu={t.sectiuni.raport} descriere={text.descriere} />
      <div className="space-y-5">
        <nav aria-label={text.perioada} className="flex flex-wrap gap-2">
          {PERIOADE.map((z) => alegere(z === zile, adresa(z, cuTeste), z ? text.zile.replace("{n}", String(z)) : text.totTimpul))}
          {alegere(cuTeste, adresa(zile, !cuTeste), text.cuTeste)}
        </nav>
        <dl data-cifre className="grid overflow-hidden rounded-card border bg-suprafata sm:grid-cols-3 sm:divide-x">
          {[
            [text.comenzi, String(r.comenzi)],
            [text.medie, lei(r.medie)],
            [text.total, lei(r.suma)],
          ].map(([nume, valoare]) => (
            <div key={nume} className="px-4 py-4 sm:px-6">
              <dt className="text-sm text-ink-slab">{nume}</dt>
              <dd className="font-titlu text-3xl tabular-nums">{valoare}</dd>
            </div>
          ))}
        </dl>
        <Caseta titlu={text.produse}>
          {r.produse.length ? (
            <ul data-produse className="divide-y">
              {r.produse.map((p) => (
                <li key={p.id} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
                  <span className="min-w-0 wrap-break-word">{p.nume}</span>
                  <span className="ml-auto tabular-nums">
                    <b>{text.bucati.replace("{n}", String(p.bucati))}</b> · {lei(p.suma)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-slab">{text.gol}</p>
          )}
        </Caseta>
        <Caseta titlu={text.surse} ajutor={text.surseAjutor}>
          {r.surse.length ? (
            <ul data-surse className="divide-y">
              {r.surse.map((s) => (
                <li key={s.sursa ?? ""} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
                  <span className="min-w-0 wrap-anywhere">{s.sursa ?? text.faraSursa}</span>
                  <span className="ml-auto tabular-nums">
                    <b>{text.comenziN.replace("{n}", String(s.comenzi))}</b> · {lei(s.suma)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-ink-slab">{text.gol}</p>
          )}
        </Caseta>
      </div>
    </>
  );
}
