/**
 * Cardul de produs: fotografia ocupă toată partea de sus, fără nimic desenat
 * peste ea, apoi numele, cantitatea, prețul și prețul pe litru.
 *
 * `imagine` este fotografia 4:5 pe fond deschis; `actiuni`, de regulă
 * <AdaugaInCos>.
 */
import Link from "@/componente/magazin/Legatura";
import { PanaLa } from "@/componente/oferte/PanaLa";
import { Buton } from "@/componente/ui/Buton";
import { Disponibilitate, Epuizat, Reducere } from "@/componente/ui/Etichete";
import { Schelet } from "@/componente/ui/Stari";
import { rute } from "@/config/rute";
import { cx } from "@/lib/cx";
import { incape } from "@/lib/incape";
import { formatLei, formatMarime, pretPeLitru, procentReducere } from "@/lib/preturi/format";

export type TexteCardProdus = {
  moneda: string;
  litru: string;
  bucati: string;
  laCerere: string;
  cerePret: string;
  peLitru: string;
  pretVechi: string;
  /** Conține `{procent}`. */
  reducere: string;
  inStoc: string;
  epuizat: string;
  deTest: string;
};

export function CardProdus(proprietati: Parameters<typeof Card>[0] & { /** Când se încheie oferta din `pret`. */ expiraLa?: number | null }) {
  const { expiraLa, ...card } = proprietati;
  if (!expiraLa || card.pretVechi === undefined) return <Card {...card} />;
  return (
    <PanaLa moment={expiraLa} dupa={<Card {...card} pret={card.pretVechi} pretVechi={undefined} />}>
      <Card {...card} />
    </PanaLa>
  );
}

function Card({
  nume,
  href,
  volumMl,
  unitati = 1,
  pret,
  pretVechi,
  inStoc,
  deTest = false,
  imagine,
  actiuni,
  texte,
  randPeTelefon = false,
}: {
  nume: string;
  href: string;
  volumMl: number;
  unitati?: number;
  /** În bani; 0 = preț la cerere, cu legătură spre contact în locul butonului de coș. */
  pret: number;
  /** Numai dacă istoricul prețurilor arată că a fost real. */
  pretVechi?: number;
  inStoc: boolean;
  deTest?: boolean;
  imagine: React.ReactNode;
  actiuni?: React.ReactNode;
  texte: TexteCardProdus;
  /** Într-o listă lungă: sub 30rem fotografia stă în stânga, ca să încapă mai multe produse pe ecran. */
  randPeTelefon?: boolean;
}) {
  const laCerere = pret <= 0;
  const marime = formatMarime(volumMl, unitati, texte);
  const procent = pretVechi ? procentReducere(pretVechi, pret) : 0;

  return (
    <article
      className={cx(
        "group relative flex h-full min-w-0 flex-col overflow-hidden rounded-card border bg-suprafata has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-4 has-[h3_a:focus-visible]:outline-primary",
        randPeTelefon && "max-[30rem]:grid max-[30rem]:grid-cols-[7.5rem_minmax(0,1fr)] max-[30rem]:content-start",
      )}
    >
      <div className={cx("relative aspect-4/5 overflow-hidden bg-spuma", randPeTelefon && "max-[30rem]:m-3 max-[30rem]:mr-0 max-[30rem]:self-start max-[30rem]:rounded-camp")}>
        <div
          className={cx(
            "size-full transition-transform duration-500 ease-apa group-hover:scale-[1.03] [&>img]:size-full [&>img]:object-cover",
            !inStoc && !laCerere && "opacity-55",
          )}
        >
          {imagine}
        </div>
        {procent > 0 && inStoc && (
          <Reducere
            text={`−${procent}%`}
            descriere={texte.reducere.replace("{procent}", String(procent))}
            className={cx("absolute top-3 left-3", randPeTelefon && "max-[30rem]:top-1.5 max-[30rem]:left-1.5 max-[30rem]:px-1.5 max-[30rem]:py-0.5")}
          />
        )}
      </div>

      <div className={cx("flex flex-1 flex-col gap-3 p-5", randPeTelefon && "max-[30rem]:contents")}>
        <div className={cx("flex flex-col gap-3", randPeTelefon && "max-[30rem]:min-w-0 max-[30rem]:gap-1.5 max-[30rem]:p-3")}>
        <div className="@container">
          {marime && <p className="text-sm text-ink-slab">{marime}</p>}
          <h3 className="titlu-incape mt-1 [--marime:var(--text-xl)] [--minim:var(--text-sm)] [--rand:1.375]" style={incape(nume)}>
            {/* linkul acoperă tot cardul; acțiunile stau deasupra lui */}
            <Link href={href} className="outline-none! after:absolute after:inset-0 hover:text-primary active:text-primary-hover">
              {nume}
            </Link>
          </h3>
        </div>

        {laCerere ? (
          <p className="font-titlu text-2xl">{texte.laCerere}</p>
        ) : (
        <div>
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-titlu text-3xl whitespace-nowrap tabular-nums">
              {formatLei(pret)} <span className="text-lg">{texte.moneda}</span>
            </span>
            {pretVechi !== undefined && procent > 0 && (
              <s className="whitespace-nowrap text-ink-slab tabular-nums">
                <span className="sr-only">{texte.pretVechi} </span>
                {formatLei(pretVechi)} {texte.moneda}
              </s>
            )}
          </p>
          {volumMl > 0 && (
            <p className="text-sm text-ink-slab">
              {formatLei(pretPeLitru(pret, volumMl, unitati))} {texte.moneda}
              {texte.peLitru}
            </p>
          )}
        </div>
        )}

        {inStoc && <Disponibilitate inStoc text={texte.inStoc} />}
        {deTest && <p className="text-xs text-avertizare">{texte.deTest}</p>}
        </div>

        {/* epuizat: un singur mesaj, fără controale care nu pot fi folosite */}
        {!inStoc ? (
          <div className={cx("mt-auto pt-1", randPeTelefon && "max-[30rem]:col-span-2 max-[30rem]:p-3 max-[30rem]:pt-0")}>
            {laCerere ? (
              <Buton href={rute.contact.cale} varianta="secundar" className="relative z-10 w-full">
                {texte.cerePret}
              </Buton>
            ) : (
              <Epuizat text={texte.epuizat} />
            )}
          </div>
        ) : (
          actiuni && (
            <div className={cx("relative z-10 mt-auto pt-1", randPeTelefon && "max-[30rem]:col-span-2 max-[30rem]:p-3 max-[30rem]:pt-0")}>{actiuni}</div>
          )
        )}
      </div>
    </article>
  );
}

export function CardProdusSchelet({ eticheta }: { eticheta: string }) {
  return (
    <div role="status" className="flex h-full min-w-0 flex-col overflow-hidden rounded-card border bg-suprafata">
      <span className="sr-only">{eticheta}</span>
      <Schelet className="aspect-4/5 rounded-none" />
      <div className="space-y-3 p-5">
        <Schelet className="h-4 w-1/4" />
        <Schelet className="h-6 w-3/4" />
        <Schelet className="h-9 w-1/2" />
        <Schelet className="h-12 w-full rounded-control" />
      </div>
    </div>
  );
}
