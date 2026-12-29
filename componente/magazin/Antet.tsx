/**
 * Antetul magazinului: bara subțire cu livrarea și programul, antetul cu meniul
 * și coșul, meniul de pe telefon și bara fixă de jos. Toate legăturile sunt în
 * HTML-ul de la server, iar meniurile (`<details>` și `popover`) se deschid și
 * fără JavaScript; componente/magazin/StareNavigare.tsx adaugă numai confortul.
 *
 * Pe o pagină care începe cu scena de sus, antetul stă în cerul ei, fără fond
 * (app/globals.css).
 */
import Link from "@/componente/magazin/Legatura";
import { Suspense, useId } from "react";
import { BucatiCos, TotalCos } from "@/componente/magazin/CosValori";
import { categoriiCuPret, type CategorieMeniu } from "@/componente/magazin/ListaCategorii";
import { SelectorLimba } from "@/componente/magazin/SelectorLimba";
import { LegaturaAcasa } from "@/componente/magazin/Sigla";
import { StareNavigare } from "@/componente/magazin/StareNavigare";
import { Fotografie } from "@/componente/magazin/Vitrina";
import { Buton } from "@/componente/ui/Buton";
import { Iconita } from "@/componente/ui/Iconita";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import type { Dictionar } from "@/dictionare/ro";
import { pragLivrare } from "@/lib/date/in-limba";
import { contacte } from "@/lib/contacte";
import { cx } from "@/lib/cx";
import { formatLei } from "@/lib/preturi/format";

const restul = [
  { id: "oferte", eticheta: "oferte" },
  { id: "companii", eticheta: "companii" },
  { id: "livrare", eticheta: "livrareScurt" },
  { id: "blog", eticheta: "blog" },
  { id: "contact", eticheta: "contact" },
] as const;

/**
 * Legătură din meniul de sus; linia de apă de sub ea arată unde ești. Marginea
 * negativă lărgește ținta (și „Blog” are 44 px) fără să depărteze cuvintele.
 */
const clasaMeniu =
  "relative -mx-2 inline-flex min-h-11 items-center justify-center px-2 text-[0.9375rem] font-semibold whitespace-nowrap after:absolute after:inset-x-2 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-200 after:ease-apa hover:after:scale-x-100 aria-[current]:after:scale-x-100";

const produse = rute.produse.cale;

type Prag = Awaited<ReturnType<typeof pragLivrare>>;

const iconitaBara = "mr-2 inline-block size-4 align-[-0.2em]";

/**
 * Fotografia mică a unei categorii, în meniuri; numele de alături e textul
 * legăturii. Fără prețuri: ar apărea pe fiecare pagină, lângă prețul ei.
 */
function Miniatura({ categorie, className, sizes }: { categorie: CategorieMeniu; className: string; sizes: string }) {
  return (
    <span className={cx("block aspect-4/5 shrink-0 overflow-hidden rounded-camp bg-spuma [&>img]:size-full [&>img]:object-cover", className)}>
      <Fotografie imagine={categorie.imagine && { ...categorie.imagine, alt: "" }} sizes={sizes} />
    </span>
  );
}

/**
 * Bara subțire de sus: pragul de livrare gratuită (din zonele de livrare) și
 * programul. Primește pragul gata citit: sub `<Suspense>` textul ar ajunge în
 * HTML ascuns și fără JavaScript bara ar rămâne goală.
 */
function BaraSus({ dict, prag }: { dict: Dictionar; prag: Prag }) {
  const { program } = contacte();
  const t = dict.antet;
  const mesaj = !prag
    ? t.faraPrag
    : prag.suma === 0
      ? t.livrareMereuGratuita
      : (prag.zona ? t.livrareGratuitaZona : t.livrareGratuita)
          .replace("{zona}", () => prag.zona ?? "")
          .replace("{suma}", formatLei(prag.suma));
  return (
    <div data-bara-sus className="relative z-30 bg-adanc text-suprafata">
      <div className="cadru relative flex min-h-11 flex-wrap items-center justify-center gap-x-8 py-1.5 text-center text-xs max-md:pr-26 sm:text-sm md:min-h-9 md:justify-between">
        {/* iconița stă în rândul de text: la un mesaj lung nu rămâne singură în margine */}
        <p className="text-balance">
          <Iconita nume={prag ? "camion" : "info"} className={iconitaBara} />
          {mesaj}
          {prag?.esteTest && ` (${t.deTest})`}
        </p>
        {/* pe telefon stă în dreapta, fără să înalțe bara cu un rând */}
        <SelectorLimba className="-my-2 max-md:absolute max-md:top-1/2 max-md:right-2 max-md:my-0 max-md:-translate-y-1/2 [&_a:hover]:text-spuma" />
        {program && (
          <p className="text-balance">
            <Iconita nume="ceas" className={iconitaBara} />
            {/* sub ecranul lat ceasul ține loc de cuvânt, ca programul să încapă pe rând */}
            <span className="max-lg:sr-only">{t.programEticheta} </span>
            {program}
          </p>
        )}
      </div>
    </div>
  );
}

/** Legătura spre coș, cu totalul. */
function CosAntet({ dict, className }: { dict: Dictionar; className?: string }) {
  return (
    <Link
      href={rute.cos.cale}
      data-nav
      data-cos
      data-deschide-cos
      className={cx(
        "relative inline-flex min-h-11 items-center gap-2 rounded-control border bg-suprafata px-3 text-sm font-bold whitespace-nowrap tabular-nums hover:bg-spuma active:bg-apa-lumina",
        className,
      )}
    >
      <Iconita nume="cos" />
      <span aria-hidden>
        <TotalCos sablon={`{suma} ${dict.componente.moneda}`} />
      </span>
      <span className="sr-only">
        <TotalCos sablon={dict.antet.cosTotal} />
      </span>
      <BucatiCos className="absolute -top-2 -right-2 grid min-w-5 place-items-center rounded-full bg-accent px-1 text-xs text-ink" />
    </Link>
  );
}

/** „Produse” cu categoriile: legătură spre toate, apoi un buton care deschide panoul. */
function MeniuProduse({ dict, categorii }: { dict: Dictionar; categorii: CategorieMeniu[] }) {
  const t = dict.antet;
  return (
    <li className="flex items-center">
      <Link href={produse} data-nav data-sectiune="/produs" className={cx(clasaMeniu, "mr-0")}>
        {dict.navigare.produse}
      </Link>
      <details data-meniu className="group -mr-2 -ml-3 xl:-mr-3">
        {/* ținta are 44 px; focusul și hover-ul se văd pe cercul din mijloc, departe de litere */}
        <summary
          aria-label={t.categorii}
          className="group/buton grid size-11 cursor-pointer list-none place-items-center outline-hidden [&::-webkit-details-marker]:hidden"
        >
          <span className="grid size-7 -translate-x-1.5 place-items-center rounded-full group-hover/buton:bg-spuma group-focus-visible/buton:outline-2 group-focus-visible/buton:outline-primary group-focus-visible/buton:outline-solid">
            <Iconita nume="chevron-jos" className="size-4 transition-transform duration-200 group-open:rotate-180" />
          </span>
        </summary>
        {/* așezat față de antet, pe toată lățimea lui */}
        <div className="absolute inset-x-0 top-full animate-apare border-y bg-suprafata shadow-medie">
          <div className="cadru grila py-8">
            <div className="col-span-3 space-y-3 border-r pr-6">
              <p className="font-titlu text-2xl">{dict.navigare.produse}</p>
              <p className="text-sm text-ink-slab">{t.produseText}</p>
              <Link href={produse} className="inline-flex min-h-11 items-center gap-2 font-bold text-primary hover:text-primary-hover">
                {t.toateProdusele}
                <Iconita nume="sageata" className="size-4" />
              </Link>
            </div>
            <ul className="col-span-9 grid grid-cols-3 gap-4">
              {categorii.map((categorie) => (
                <li key={categorie.slug}>
                  <Link
                    href={`${produse}/${categorie.slug}`}
                    data-nav
                    className="group/cat flex h-full items-center gap-4 rounded-card p-2 hover:bg-fundal-adanc aria-[current]:bg-fundal-adanc"
                  >
                    <Miniatura categorie={categorie} className="w-16 xl:w-24" sizes="6rem" />
                    <span className="min-w-0 font-titlu text-lg leading-snug text-balance group-hover/cat:text-primary">{categorie.nume}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </li>
  );
}

/** Meniul de pe telefon și tabletă: o foaie care vine din dreapta. */
function MeniuMobil({ id, dict, categorii }: { id: string; dict: Dictionar; categorii: CategorieMeniu[] }) {
  const t = dict.antet;
  const { telefon, program } = contacte();
  const mare = "flex min-h-13 items-center justify-between gap-4 border-b font-titlu text-2xl hover:text-primary aria-[current]:text-primary";
  return (
    <div id={id} popover="auto" role="dialog" aria-label={t.meniu} data-meniu-mobil className="meniu-mobil">
      <div className="flex min-h-full flex-col">
        <div className="flex h-(--inaltime-antet) shrink-0 items-center justify-between gap-4 border-b px-5">
          <LegaturaAcasa dict={dict} />
          <button
            type="button"
            popoverTarget={id}
            popoverTargetAction="hide"
            aria-label={t.inchide}
            data-inchide
            className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-spuma active:bg-apa-lumina"
          >
            <Iconita nume="inchide" />
          </button>
        </div>
        <nav aria-label={dict.comun.meniuPrincipal} className="flex-1 px-5 pt-1 pb-3">
          <ul>
            <li className="border-b pb-3">
              <Link href={produse} data-nav data-sectiune="/produs" className={cx(mare, "border-b-0")}>
                {dict.navigare.produse}
                <Iconita nume="sageata" className="size-5 text-primary" />
              </Link>
              <ul aria-label={t.categorii}>
                {categorii.map((categorie) => (
                  <li key={categorie.slug}>
                    <Link
                      href={`${produse}/${categorie.slug}`}
                      data-nav
                      className="flex min-h-13 items-center gap-4 rounded-card py-1 hover:bg-fundal-adanc aria-[current]:bg-fundal-adanc"
                    >
                      <Miniatura categorie={categorie} className="w-11" sizes="2.75rem" />
                      <span className="min-w-0 leading-snug font-semibold">{categorie.nume}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
            {restul.map(({ id: ruta }) => (
              <li key={ruta}>
                <Link href={rute[ruta].cale} data-nav className={mare}>
                  {dict.navigare[ruta]}
                </Link>
              </li>
            ))}
          </ul>
          <SelectorLimba className="pt-1" />
          <ul className="flex flex-wrap gap-x-6 pt-1 text-sm">
            {(["despre", "intrebari"] as const).map((ruta) => (
              <li key={ruta}>
                <Link href={rute[ruta].cale} data-nav className="inline-flex min-h-11 items-center font-semibold underline-offset-4 hover:underline">
                  {dict.navigare[ruta]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* lipite jos: numărul și comanda nu rămân sub ecran; culcat, stau pe un rând */}
        <div className="sticky bottom-0 space-y-2 border-t bg-spuma px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] scund:flex scund:items-center scund:justify-between scund:gap-3 scund:space-y-0 scund:py-2">
          {telefon && (
            <a href={telefon.href} className="flex min-h-11 items-center gap-3 font-titlu text-2xl whitespace-nowrap tabular-nums scund:gap-2 scund:text-lg">
              <Iconita nume="telefon" className="size-5 text-primary" />
              {telefon.text}
            </a>
          )}
          {program && <p className="text-sm text-ink-slab [@media(height<44rem)]:hidden">{t.program.replace("{program}", () => program)}</p>}
          <Buton
            href={produse}
            varianta="cumpara"
            marime="mare"
            iconitaDupa="sageata"
            className={cx("w-full scund:text-base scund:whitespace-nowrap", telefon && "scund:ml-auto scund:w-auto scund:px-4")}
          >
            {t.comanda}
          </Buton>
        </div>
      </div>
    </div>
  );
}

/**
 * Bara fixă de jos, pe ecranele fără meniu în antet: Produse, telefon, coș.
 * Layout-ul o pune după subsol: la tastatură vine întâi conținutul.
 */
export async function BaraJos({ dict: primit }: { dict?: Dictionar }) {
  const dict = primit ?? (await getDictionar());
  const t = dict.antet;
  const { telefon } = contacte();
  // pe un ecran scund (telefon culcat) iconița stă lângă text, iar bara e mai joasă
  const element =
    "flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-center text-xs font-bold scund:min-h-11 scund:flex-row scund:gap-2 scund:py-0";
  return (
    <nav
      aria-label={t.baraRapida}
      data-bara-jos
      className="fixed inset-x-0 bottom-0 z-20 border-t bg-suprafata pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] shadow-medie lg:hidden"
    >
      <ul className="grid grid-cols-3">
        <li>
          <Link href={produse} data-nav data-sectiune="/produs" className={cx(element, "active:bg-apa-lumina aria-[current]:text-primary")}>
            <Iconita nume="sticla" />
            {dict.navigare.produse}
          </Link>
        </li>
        <li className="border-x">
          {telefon ? (
            <a href={telefon.href} className={cx(element, "active:bg-apa-lumina")}>
              <Iconita nume="telefon" />
              {t.suna}
            </a>
          ) : (
            // fără număr, butonul duce la pagina de contact și spune asta
            <Link href={rute.contact.cale} data-nav className={cx(element, "active:bg-apa-lumina aria-[current]:text-primary")}>
              <Iconita nume="telefon" />
              {dict.navigare.contact}
            </Link>
          )}
        </li>
        <li>
          <Link href={rute.cos.cale} data-nav data-deschide-cos className={cx(element, "bg-accent text-ink active:bg-accent-apasat")}>
            <Iconita nume="cos" />
            <span className="tabular-nums" aria-hidden>
              <TotalCos sablon={`${t.cos} · {suma} ${dict.componente.moneda}`} />
            </span>
            <span className="sr-only">
              <TotalCos sablon={t.cosTotal} />
            </span>
          </Link>
        </li>
      </ul>
    </nav>
  );
}

type PropVedere = { redus: boolean; dict: Dictionar; categorii: CategorieMeniu[]; prag: Prag };

function Vedere({ redus, dict, categorii, prag }: PropVedere) {
  const meniu = useId();
  const t = dict.antet;
  const { telefon } = contacte();
  return (
    <>
      {/* primul element la tastatură, peste bara de sus când primește focus */}
      <a
        href="#continut"
        className="sr-only rounded-control bg-suprafata font-bold text-primary shadow-medie focus:not-sr-only focus:fixed! focus:top-2 focus:left-2 focus:z-50 focus:px-4! focus:py-3!"
      >
        {dict.comun.sariLaContinut}
      </a>
      {!redus && <BaraSus dict={dict} prag={prag} />}
      <header data-antet className="antet z-30">
        <div className="cadru flex h-full items-center gap-3">
          <LegaturaAcasa dict={dict} className="mr-auto lg:mr-6 xl:mr-10" />
          {!redus && (
            <nav aria-label={dict.comun.meniuPrincipal} className="mr-auto hidden lg:block">
              <ul className="flex items-center gap-4 xl:gap-7">
                <MeniuProduse dict={dict} categorii={categorii} />
                {restul.map(({ id, eticheta }) => (
                  <li key={id}>
                    <Link href={rute[id].cale} data-nav className={clasaMeniu}>
                      {dict.navigare[eticheta]}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {telefon && (
            <a
              href={telefon.href}
              className={cx(
                "min-h-11 min-w-11 items-center justify-center gap-2 text-[0.9375rem] font-bold whitespace-nowrap tabular-nums hover:text-primary",
                // cu meniu, pe telefon numărul e în bara de jos
                redus ? "inline-flex" : "hidden lg:inline-flex",
              )}
            >
              <Iconita nume="telefon" className="size-5 text-primary" />
              <span className="sr-only xl:not-sr-only">{telefon.text}</span>
            </a>
          )}
          {/* pe telefon nu încape lângă siglă: stă sub antet */}
          {redus && <SelectorLimba className="max-sm:hidden" />}
          {/* sub ecranul lat fără ramă: bara de jos e butonul de coș mai vizibil */}
          <CosAntet dict={dict} className={redus ? undefined : "max-lg:border-transparent max-lg:bg-transparent"} />
          {!redus && (
            <button
              type="button"
              popoverTarget={meniu}
              aria-label={t.meniu}
              data-deschide-meniu
              className="-mr-2 grid size-11 shrink-0 place-items-center rounded-control hover:bg-spuma active:bg-apa-lumina lg:hidden"
            >
              <Iconita nume="meniu" className="size-6" />
            </button>
          )}
        </div>
      </header>
      {redus && (
        <div className="cadru flex justify-end sm:hidden">
          <SelectorLimba />
        </div>
      )}
      {!redus && <MeniuMobil id={meniu} dict={dict} categorii={categorii} />}
      {/* citește adresa, deci nu poate ține pe loc restul antetului */}
      <Suspense>
        <StareNavigare />
      </Suspense>
    </>
  );
}

/** `redus`: în procesul de cumpărare, numai sigla, telefonul și coșul. */
export async function Antet({ redus = false, dict: primit }: { redus?: boolean; dict?: Dictionar }) {
  // pagina 404 globală nu are limbă în adresă și trimite dicționarul
  const dict = primit ?? (await getDictionar());
  const [categorii, prag] = redus ? [[], null] : await Promise.all([categoriiCuPret(), pragLivrare()]);
  return <Vedere redus={redus} dict={dict} categorii={categorii} prag={prag} />;
}
