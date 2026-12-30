/**
 * Un document legal: capul cu apă, rezumatul, cuprinsul care rămâne la vedere și
 * secțiunile ca straturi numerotate. Textele vin din dictionare/legal.ts.
 */
import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/componente/magazin/Legatura";
import { fotografii } from "@/componente/grafica/fotografii";
import { AlegeriConsimtamant } from "@/componente/legal/Consimtamant";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Cuprins } from "@/componente/ui/Cuprins";
import { rute } from "@/config/rute";
import { DE_COMPLETAT, site } from "@/config/site";
import { getDictionar } from "@/dictionare";
import type { Dictionar } from "@/dictionare/ro";
import { incape } from "@/lib/incape";
import { metodeDisponibile } from "@/lib/plati";
import { ZILE_REVOCARE } from "@/lib/retur/formular";
import { metadataRuta } from "@/lib/seo/metadata";
import { cx } from "@/lib/cx";

type IdDocument = "confidentialitate" | "termeni" | "cookies";
const documente: IdDocument[] = ["confidentialitate", "termeni", "cookies"];

/** Datele operatorului; ce lipsește se vede ca lipsă, nu se ascunde. */
function Operator({ t }: { t: Dictionar["legal"] }) {
  const { juridic, contact } = site;
  const randuri = [
    ["denumire", juridic.denumire],
    ["idno", juridic.idno],
    ["adresa", juridic.adresa],
    ["codTva", juridic.codTva],
    ["telefon", contact.telefon],
    ["email", contact.email],
  ] as const;
  return (
    <dl className="mt-4 divide-y border-y">
      {randuri
        .filter(([, v]) => v)
        .map(([camp, v]) => (
          <div key={camp} className="grid gap-x-4 py-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <dt className="text-sm text-ink-slab">{t.operator[camp]}</dt>
            <dd className={cx("wrap-anywhere", v === DE_COMPLETAT && "text-ink-slab italic")}>{v === DE_COMPLETAT ? t.deCompletat : v}</dd>
          </div>
        ))}
    </dl>
  );
}

export function paginaLegala(id: IdDocument) {
  async function generateMetadata(): Promise<Metadata> {
    return metadataRuta(id);
  }

  async function Pagina() {
    const dict = await getDictionar();
    const t = dict.legal;
    const d = t[id];
    // aceleași metode ca în formularul de comandă
    const metode = [...new Set([...metodeDisponibile(false), ...metodeDisponibile(true)])];
    const plata = metode.map((m) => dict.comanda.plata[m].nume.toLocaleLowerCase("ro")).join(", ");
    const pune = (text: string) => {
      const plin = text.replaceAll("{zile}", String(ZILE_REVOCARE)).replaceAll("{plata}", plata);
      return plin.charAt(0).toLocaleUpperCase("ro") + plin.slice(1);
    };

    return (
      <>
        <header data-loc-scena="legal" className="relative overflow-hidden bg-linear-to-b from-apa-lumina/80 to-apa-lumina/40">
          <div className="cadru pt-[calc(0.5rem+var(--sub-antet,0px))] pb-8 lg:pt-[calc(1.5rem+var(--sub-antet,0px))] lg:pb-12">
            <Breadcrumb {...urmaDe(dict, { nume: dict.pagini[id] })} />
            <div className="grid items-end gap-x-8 pt-3 sm:grid-cols-[minmax(0,1fr)_12rem] lg:grid-cols-12">
              <div className="@container space-y-4 self-center lg:col-span-8">
                <h1 className="titlu-incape text-balance sm:[--marime:var(--text-4xl)] sm:[--rand:var(--text-4xl--line-height)] lg:[--marime:var(--text-5xl)] lg:[--rand:var(--text-5xl--line-height)]" style={incape(dict.pagini[id])}>
                  {dict.pagini[id]}
                </h1>
                <p className="max-w-xl lg:text-lg">{d.introducere}</p>
                {t.proiect ? <p className="max-w-xl border-l-4 border-avertizare bg-fundal-avertizare px-4 py-3 text-sm">{t.proiect}</p> : null}
                <p className="text-sm text-ink-slab">{t.versiune}</p>
              </div>
              <Image
                src={fotografii.paharGol}
                alt=""
                sizes="12rem"
                className="hidden aspect-4/5 w-full mask-radial-[60%_56%] mask-radial-from-70% mask-x-from-70% mask-y-from-85% object-cover sm:block lg:col-span-3 lg:col-start-10 lg:max-h-72"
              />
            </div>
            <dl aria-label={t.peScurt} className="mt-8 grid gap-x-8 border-t border-ink sm:grid-cols-3">
              {d.peScurt.map(([nume, valoare]) => (
                <div key={nume} className="border-b py-4 sm:border-b-0">
                  <dt className="text-sm text-ink-slab">{nume}</dt>
                  <dd className="mt-1 font-titlu text-xl">{pune(valoare)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </header>

        <div className="cadru grila gap-y-10 py-10 lg:py-20">
          <div className="col-span-12 min-w-0 lg:col-span-4">
            <div className="space-y-8 lg:sticky lg:top-28">
              <Cuprins titlu={t.cuprins} sectiuni={d.sectiuni} />
              <nav aria-label={t.documente} className="hidden lg:block">
                <ul className="divide-y border-y">
                  {documente.map((doc) => (
                    <li key={doc}>
                      <Link
                        href={rute[doc].cale}
                        aria-current={doc === id ? "page" : undefined}
                        className="flex min-h-11 items-center underline-offset-4 hover:text-primary hover:underline aria-[current=page]:font-bold"
                      >
                        {dict.navigare[doc]}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>

          <div className="col-span-12 min-w-0 space-y-12 lg:col-span-8 lg:space-y-16">
            {d.sectiuni.map((s, i) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-titlu`} className="scroll-mt-4 border-t border-ink pt-4">
                <p aria-hidden className="font-titlu text-4xl text-primary tabular-nums">
                  {i + 1}
                </p>
                <h2 id={`${s.id}-titlu`} className="mt-1 text-2xl lg:text-3xl">
                  {s.titlu}
                </h2>
                <div className="mt-4 max-w-prose space-y-3 wrap-break-word">
                  {s.paragrafe?.map((p) => (
                    <p key={p}>{pune(p)}</p>
                  ))}
                  {s.lista && (
                    <ul className="list-disc space-y-2 pl-5">
                      {s.lista.map((e) => (
                        <li key={e}>{pune(e)}</li>
                      ))}
                    </ul>
                  )}
                </div>
                {s.fise?.map((f, j) => (
                  <div key={f.titlu} className={cx("mt-5 rounded-panou p-4 sm:p-6", j % 2 ? "bg-spuma" : "bg-nisip")}>
                    <h3 className="text-xl wrap-anywhere">{f.titlu}</h3>
                    <dl className="mt-3 divide-y border-t">
                      {f.randuri.map(([nume, valoare]) => (
                        <div key={nume} className="grid gap-x-4 py-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
                          <dt className="text-sm text-ink-slab">{nume}</dt>
                          <dd>{valoare}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
                {s.bloc === "operator" && <Operator t={t} />}
                {s.bloc === "alegeri" && (
                  <div className="mt-5 rounded-panou border bg-suprafata p-4 sm:p-6">
                    <AlegeriConsimtamant texte={dict.consimtamant} />
                  </div>
                )}
                {s.legaturi && (
                  <ul className="mt-4 flex flex-wrap gap-x-6">
                    {s.legaturi.map((l) => (
                      <li key={l.ruta}>
                        <Link href={rute[l.ruta].cale} className="inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
                          {l.text}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      </>
    );
  }

  return { generateMetadata, Pagina };
}
