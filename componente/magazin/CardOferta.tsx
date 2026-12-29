/**
 * Cardul de ofertă: fotografia alături de ce cuprinde oferta, cât costă, cât
 * economisești și perioada reală.
 */
import { Buton } from "@/componente/ui/Buton";
import { Eticheta, Reducere } from "@/componente/ui/Etichete";
import { Iconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";
import { incape } from "@/lib/incape";
import { formatLei, procentReducere } from "@/lib/preturi/format";

export type TexteCardOferta = {
  fel: string;
  contine: string;
  pret: string;
  pretFaraOferta: string;
  economisesti: string;
  /** Conține `{procent}`. */
  reducere: string;
  moneda: string;
  vezi: string;
  incheiata: string;
  alternative: string;
};

/** O ofertă încheiată nu mai are preț de cumpărare. */
type Pret =
  | { incheiata: true; pret?: never; pretFaraOferta?: never }
  | {
      incheiata?: false;
      /** Prețul ofertei, în bani. */
      pret: number;
      /** Cât ar costa aceleași produse fără ofertă. Numai dacă e real. */
      pretFaraOferta?: number;
    };

export function CardOferta({
  nume,
  href,
  hrefAlternative,
  include,
  pret,
  pretFaraOferta,
  perioada,
  conditii,
  incheiata = false,
  imagine,
  texte,
  beneficiu,
  nivel = 3,
}: Pret & {
  nume: string;
  href: string;
  hrefAlternative: string;
  include: string[];
  /** Perioada reală, deja formatată. */
  perioada: string;
  conditii?: string;
  /** Fotografie pe orizontală, pe fond deschis. */
  imagine: React.ReactNode;
  texte: TexteCardOferta;
  /** Ce aduce o ofertă care nu schimbă prețul, de exemplu livrarea gratuită. */
  beneficiu?: string;
  /** Nivelul titlului: depinde de ce e deasupra cardului în pagină. */
  nivel?: 2 | 3;
}) {
  const Titlu = `h${nivel}` as const;
  // economia și procentul se calculează din cele două prețuri, deci nu pot diferi
  const economie = pret !== undefined && pretFaraOferta !== undefined ? pretFaraOferta - pret : 0;
  const procent = economie > 0 ? procentReducere(pretFaraOferta!, pret!) : 0;

  // alături când cardul e lat, ca prețul și butonul să stea pe același ecran cu fotografia. Sub
  // 72rem coloana de text e strânsă, altfel fotografia ar deveni înaltă și ar pierde din produse.
  // Contează lățimea cardului, nu a ecranului: într-o coloană îngustă textul stă dedesubt
  return (
    <div className="@container min-w-0">
      <article className="grid min-w-0 overflow-hidden rounded-panou border bg-suprafata @2xl:grid-cols-2 @3xl:grid-cols-[3fr_2fr] @6xl:grid-cols-[7fr_5fr]">
        <div className="relative min-h-0 bg-spuma">
          {/* alături de text fotografia umple coloana, dar nu devine mai lată de 3:2: altfel, lângă un text
              scurt, ar rămâne fără capacele și bazele recipientelor */}
          <div aria-hidden className="hidden @2xl:block @2xl:aspect-3/2" />
          <div
            className={cx(
              "aspect-5/4 @2xl:absolute @2xl:inset-0 @2xl:aspect-auto [&>img]:size-full [&>img]:object-cover",
              incheiata && "opacity-55",
            )}
          >
            {imagine}
          </div>
          {procent > 0 && (
            <Reducere
              text={`−${procent}%`}
              descriere={texte.reducere.replace("{procent}", String(procent))}
              className="absolute top-4 left-4"
            />
          )}
        </div>

        <div className="min-w-0 space-y-6 p-6 @xl:p-10 @3xl:space-y-4 @3xl:p-6 @6xl:space-y-6 @6xl:p-12">
          <div className="@container space-y-2">
            {incheiata ? (
              <Eticheta ton="neutru" iconita="ceas">
                {texte.incheiata}
              </Eticheta>
            ) : (
              <p className="text-sm font-bold tracking-[0.14em] text-primary uppercase">{texte.fel}</p>
            )}
            <Titlu className="titlu-incape" style={incape(nume)}>
              {nume}
            </Titlu>
          </div>

          <div>
            <p className="text-sm font-bold">{texte.contine}</p>
            <ul className="mt-2 divide-y border-y">
              {include.map((element) => (
                <li key={element} className="flex items-center gap-3 py-2 @3xl:py-1.5 @6xl:py-2">
                  <Iconita nume="bifa" className="size-4 text-primary" />
                  <span className="min-w-0">{element}</span>
                </li>
              ))}
            </ul>
          </div>

          {pret !== undefined && (
            <div className="space-y-1">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <span className="sr-only">{texte.pret} </span>
                <span className="font-titlu text-4xl whitespace-nowrap tabular-nums">
                  {formatLei(pret)} <span className="text-xl">{texte.moneda}</span>
                </span>
                {economie > 0 && (
                  <s className="text-lg whitespace-nowrap text-ink-slab tabular-nums">
                    <span className="sr-only">{texte.pretFaraOferta} </span>
                    {formatLei(pretFaraOferta!)} {texte.moneda}
                  </s>
                )}
              </p>
              {economie > 0 && (
                <p className="font-bold text-succes">
                  {texte.economisesti} {formatLei(economie)} {texte.moneda}
                </p>
              )}
              {/* nivelul apei: cât plătești din prețul fără ofertă; golul este economia */}
              {economie > 0 && (
                <div aria-hidden className="h-2 max-w-xs overflow-hidden rounded-full border border-dashed border-succes">
                  <div className="h-full rounded-full bg-secondary" style={{ width: `${(pret / pretFaraOferta!) * 100}%` }} />
                </div>
              )}
            </div>
          )}

          {beneficiu && <p className="font-bold text-succes">{beneficiu}</p>}

          {incheiata ? (
            <Buton href={hrefAlternative} varianta="secundar" iconitaDupa="sageata">
              {texte.alternative}
            </Buton>
          ) : (
            <Buton href={href} varianta="cumpara" marime="mare" iconitaDupa="sageata" className="w-full sm:w-auto">
              {texte.vezi}
            </Buton>
          )}

          <div className="space-y-1 text-sm text-ink-slab">
            <p className="flex items-center gap-2">
              <Iconita nume="calendar" className="size-4" />
              {perioada}
            </p>
            {conditii && <p>{conditii}</p>}
          </div>
        </div>
      </article>
    </div>
  );
}
