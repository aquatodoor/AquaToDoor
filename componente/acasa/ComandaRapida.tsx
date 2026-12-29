/**
 * Comanda rapidă: o foaie de comandă, câte un rând de produs cu fotografia,
 * prețul, prețul pe litru și butonul. Rândurile sunt joase intenționat: pe
 * telefon primul buton trebuie să fie în primele două ecrane.
 */
import Link from "@/componente/magazin/Legatura";
import { textAdauga, textConfirmare, type ProdusAcasa } from "@/componente/acasa/date";
import { LegaturaSectiune, TitluSectiune } from "@/componente/acasa/Titlu";
import { ButonCos } from "@/componente/magazin/ButonCos";
import { Fotografie } from "@/componente/magazin/Vitrina";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { PanaLa } from "@/componente/oferte/PanaLa";
import { formatLei, formatMarime, pretPeLitru } from "@/lib/preturi/format";

/** Volumul, prețurile și oferta unui produs; `pret` e cel de plată. */
function Preturi({ p, dict, pret, oferta }: { p: ProdusAcasa; dict: Dictionar; pret: number; oferta?: string | null }) {
  const t = dict.acasa.rapida;
  const c = dict.componente;
  return (
    <>
      <p className="text-sm text-ink-slab">
        {formatMarime(p.volumMl, p.unitati, c.card)}
        {p.volumMl > 0 && (
          <>
            <span aria-hidden> · </span>
            <span className="whitespace-nowrap">
              {formatLei(pretPeLitru(pret, p.volumMl, p.unitati))} {c.moneda}
              {c.card.peLitru}
            </span>
          </>
        )}
      </p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
        <span className="font-titlu text-3xl whitespace-nowrap tabular-nums">
          {formatLei(pret)} <span className="text-lg">{c.moneda}</span>
        </span>
        {pret < p.pret && (
          <s className="whitespace-nowrap text-ink-slab tabular-nums">
            <span className="sr-only">{t.faraOferta} </span>
            {formatLei(p.pret)} {c.moneda}
          </s>
        )}
      </p>
      {oferta && <p className="text-sm font-bold text-succes">{oferta}</p>}
    </>
  );
}

export function ComandaRapida({
  produse,
  fapte,
  dict,
}: {
  produse: ProdusAcasa[];
  /** Ce se știe despre livrare și plată, ca perechi scurte. */
  fapte: { nume: string; valoare: string; href?: string }[];
  dict: Dictionar;
}) {
  const t = dict.acasa.rapida;

  return (
    <section id="comanda-rapida" aria-labelledby="comanda-rapida-titlu" className="bg-suprafata py-10 lg:py-24">
      <div className="cadru grila gap-y-6 lg:grid-rows-[auto_1fr]">
        <TitluSectiune id="comanda-rapida-titlu" titlu={t.titlu} text={t.text} className="col-span-12 self-start lg:col-span-4" />

        <ul className="col-span-12 divide-y border-y border-t-ink lg:col-span-8 lg:row-span-2">
          {produse.map((p) => (
            <li key={p.slug} className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 py-5 sm:grid-cols-[8rem_minmax(0,1fr)_16rem] sm:gap-x-8 lg:py-6">
              {/* numele de alături duce la același produs: fotografia nu se repetă la tastatură */}
              <Link
                href={`/produs/${p.slug}`}
                tabIndex={-1}
                aria-hidden
                className="block aspect-4/5 overflow-hidden rounded-card bg-spuma [&>img]:size-full [&>img]:object-cover"
              >
                <Fotografie imagine={p.imagine} sizes="(width >= 40rem) 8rem, 6rem" />
              </Link>
              <div className="min-w-0">
                <h3 className="text-lg leading-snug sm:text-xl">
                  <Link href={`/produs/${p.slug}`} className="hover:text-primary">
                    {p.nume}
                  </Link>
                </h3>
                <PanaLa moment={p.expiraLa} dupa={<Preturi p={p} dict={dict} pret={p.pret} />}>
                  <Preturi p={p} dict={dict} pret={p.pretAcum} oferta={p.oferta} />
                </PanaLa>
                {p.esteTest && <p className="text-xs text-avertizare">{dict.comun.produsDeTest}</p>}
              </div>
              <ButonCos
                slug={p.slug}
                nume={p.nume}
                texte={textAdauga(dict)}
                confirmare={textConfirmare(dict)}
                className="col-span-2 sm:col-span-1"
              />
            </li>
          ))}
        </ul>

        <div className="col-span-12 lg:col-span-4 lg:self-start">
          <dl className="max-w-sm divide-y border-b text-sm">
            {fapte.map((f) => (
              <div key={f.nume} className="flex justify-between gap-6 py-3">
                <dt className="text-ink-slab">{f.nume}</dt>
                <dd className="text-right font-bold">
                  {f.href ? (
                    <a href={f.href} className="hover:text-primary">
                      {f.valoare}
                    </a>
                  ) : (
                    f.valoare
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <LegaturaSectiune href={rute.produse.cale} className="mt-3">
            {t.toate}
          </LegaturaSectiune>
        </div>
      </div>
    </section>
  );
}
