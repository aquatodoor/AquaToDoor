"use client";

/**
 * Comanda pe o singură pagină, fără cont: cine, unde, când, cum plătește. Sumele
 * din dreapta vin de la server, iar la trimitere serverul le socotește din nou.
 */
import Link from "@/componente/magazin/Legatura";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { MetodaPlataAlegere, OraLivrare, ZiCalendar } from "@/componente/comanda/Alegeri";
import { ImagineProdus } from "@/componente/cos/folosesteCos";
import { BaraLivrare } from "@/componente/magazin/BaraLivrare";
import { Buton } from "@/componente/ui/Buton";
import { Camp, CampLista, Comutator } from "@/componente/ui/Camp";
import { Iconita } from "@/componente/ui/Iconita";
import { Incarcare, StareEroare, StareGoala } from "@/componente/ui/Stari";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { atribuireCurenta, comert, marcheazaComanda, trimite as raporteaza } from "@/lib/analiza/client";
import { useLimba } from "@/componente/magazin/Legatura";
import { localizeaza } from "@/lib/seo/limbi";
import { trimiteComanda, type IntrareComanda, type RaspunsComanda } from "@/lib/comenzi/actiuni";
import { campuriComanda, valideazaComanda, type CampComanda, type EroareCamp, type FormularComandaSite } from "@/lib/comenzi/formular";
import { zileDeLivrare, zonaPentru } from "@/lib/comenzi/reguli";
import { useAcord } from "@/lib/consimtamant";
import { actualizeazaCos, bucati, cheieDetalii, golesteCos, useCos, useDetaliiCos, useInBrowser } from "@/lib/cos/depozit";
import { metodeDisponibile } from "@/lib/plati";
import { formatLei, formatMarime } from "@/lib/preturi/format";

export type ZonaFormular = {
  nume: string;
  localitati: string[];
  intervale: { zile: number[]; deLa: string; panaLa: string }[];
};

export type TexteFormular = {
  comanda: Dictionar["comanda"];
  cos: { gol: { titlu: string; text: string; actiune: string }; eroare: { titlu: string; text: string; actiune: string }; seIncarca: string };
  livrare: { eticheta: string; pana: string; atins: string; moneda: string };
  fotografie: string;
  litru: string;
  bucati: string;
  moneda: string;
};

/** Câte zile de livrare se oferă. */
const ZILE = 8;

const gol: FormularComandaSite = {
  persoana: "fizica",
  nume: "",
  telefon: "",
  email: "",
  localitate: "",
  strada: "",
  detalii: "",
  data: "",
  interval: "",
  plata: "NUMERAR_LA_LIVRARE",
  denumire: "",
  idno: "",
  codTva: "",
  adresaJuridica: "",
};

const CHEIE_COMANDA = "cheie-comanda-v1";

/** Erorile care nu mai pot fi adevărate după ce se schimbă câmpul. */
function faraErorileVechi(erori: Partial<Record<CampComanda, EroareCamp>>, camp: keyof FormularComandaSite) {
  const rest = { ...erori };
  if (camp !== "persoana") delete rest[camp];
  // ziua și intervalul se aleg singure din zona localității
  if (camp === "localitate") {
    delete rest.data;
    delete rest.interval;
  }
  // datele firmei și emailul cerut pentru factură țin de felul clientului
  if (camp === "persoana") {
    delete rest.denumire;
    delete rest.idno;
    delete rest.codTva;
    delete rest.adresaJuridica;
    if (rest.email === "emailFirma") delete rest.email;
  }
  return rest;
}

/** În browser rămâne numai o amprentă, nu telefonul și strada în clar. */
function rezumat(text: string) {
  let a = 0x811c9dc5;
  let b = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x01000193);
    b = Math.imul(b ^ text.charCodeAt(i), 0x5bd1e995);
  }
  return `${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`;
}

/**
 * Cheia de idempotență: aceeași cât timp comanda e aceeași, și după o reîncărcare
 * sau din altă filă. `getRandomValues` merge și pe http, în rețeaua locală.
 */
function cheieComanda(amprenta: string) {
  try {
    const salvata = JSON.parse(localStorage.getItem(CHEIE_COMANDA) ?? "null") as { a?: string; k?: string } | null;
    if (salvata?.a === amprenta && salvata.k) return salvata.k;
  } catch {
    // o valoare stricată se înlocuiește
  }
  const k = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  try {
    localStorage.setItem(CHEIE_COMANDA, JSON.stringify({ a: amprenta, k }));
  } catch {
    // fără stocare, dublurile le oprește serverul
  }
  return k;
}

type Refuz = NonNullable<Extract<RaspunsComanda, { ok: false }>["refuz"]>["cod"] | "retea";

/** Refuzuri după care coșul sau totalul de pe ecran nu mai sunt cele bune. */
const refacCosul: Refuz[] = ["pret", "stoc", "produs", "zona", "comandaMinima"];

function Pas({ numar, titlu, children }: { numar: number; titlu: string; children: React.ReactNode }) {
  return (
    // linia de apă care leagă pașii, ca pe prima pagină
    <section aria-labelledby={`pas-${numar}`} className="relative border-l border-ink pb-10 pl-7 last:border-transparent last:pb-0 sm:pl-10">
      <span
        aria-hidden
        className="absolute top-0 -left-4 grid size-8 place-items-center rounded-full border border-ink bg-suprafata font-titlu text-primary tabular-nums"
      >
        {numar}
      </span>
      <h2 id={`pas-${numar}`} className="mb-5 text-2xl">
        {titlu}
      </h2>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

export function FormularComanda({ zone, texte, emailActiv }: { zone: ZonaFormular[]; texte: TexteFormular; emailActiv: boolean }) {
  const t = texte.comanda;
  const router = useRouter();
  const limba = useLimba();
  const inBrowser = useInBrowser();
  const cos = useCos();
  const detalii = useDetaliiCos();
  const localitati = [...new Set(zone.flatMap((z) => z.localitati))];
  const [valori, setValori] = useState<FormularComandaSite>({ ...gol, localitate: localitati.length === 1 ? localitati[0] : "" });
  const [erori, setErori] = useState<Partial<Record<CampComanda, EroareCamp>>>({});
  const [refuz, setRefuz] = useState<{ cod: Refuz; detalii: string } | null>(null);
  const [inLucru, setInLucru] = useState(false);
  const [trimisa, setTrimisa] = useState(false);
  const [control, setControl] = useState("");
  const formular = useRef<HTMLFormElement>(null);

  const firma = valori.persoana === "companie";
  const zona = valori.localitate ? zonaPentru(zone, valori.localitate) : undefined;
  const zile = inBrowser && zona ? zileDeLivrare(zona, ZILE) : [];
  // o zi sau un interval care nu mai există la zona aleasă cade pe primul liber
  const ziua = zile.find((z) => z.data === valori.data) ?? zile[0];
  const interval = ziua?.intervale.includes(valori.interval) ? valori.interval : (ziua?.intervale[0] ?? "");
  const metode = metodeDisponibile(firma);
  const plata = metode.find((m) => m === valori.plata) ?? metode[0];
  const completat: FormularComandaSite = { ...valori, data: ziua?.data ?? "", interval, plata };

  const cheie = cheieDetalii(cos.linii, valori.localitate);
  const date = detalii.date;
  const laZi = detalii.stare === "gata" && detalii.pentru === cheie;
  const vechi = !trimisa && cos.linii.length > 0 && detalii.pentru !== cheie && detalii.stare !== "incarcare";

  useEffect(() => {
    if (vechi) void actualizeazaCos(valori.localitate);
  }, [vechi, cheie, valori.localitate]);

  // o dată pentru același coș, chiar dacă se schimbă localitatea sau livrarea
  const acord = useAcord("analiza");
  const inceputa = useRef("");
  useEffect(() => {
    const continut = JSON.stringify(cos.linii);
    if (!acord || !date || !cos.linii.length || !laZi || inceputa.current === continut) return;
    if (raporteaza("begin_checkout", comert(date.produse, date.linii))) inceputa.current = continut;
  }, [acord, date, laZi, cos.linii]);

  // pagina ascunsă de Next.js (cacheComponents) își păstrează starea: la
  // întoarcere nu mai arată comanda abia trimisă
  useLayoutEffect(
    () => () => {
      setTrimisa(false);
      setInLucru(false);
      setRefuz(null);
    },
    [],
  );

  const schimba = (camp: keyof FormularComandaSite, valoare: string) => {
    setValori((v) => ({ ...v, [camp]: valoare }));
    setRefuz(null);
    setErori((e) => faraErorileVechi(e, camp));
  };

  const camp = (nume: Exclude<CampComanda, "plata">) => ({
    name: nume,
    value: valori[nume],
    eroare: erori[nume] && t.erori[erori[nume]],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => schimba(nume, e.target.value),
  });

  function arataErori(gresite: Partial<Record<CampComanda, EroareCamp>>) {
    setErori(gresite);
    const primul = campuriComanda.find((c) => gresite[c]);
    formular.current?.querySelector<HTMLElement>(`[name="${primul}"]`)?.focus();
  }

  async function trimite(e: React.FormEvent) {
    e.preventDefault();
    if (inLucru) return;
    setRefuz(null);
    const verificat = valideazaComanda(completat);
    if (verificat.erori) return arataErori(verificat.erori);
    setErori({});
    // totalul trimis este cel de pe ecran; cât se recalculează, butonul așteaptă
    if (!date || !laZi) return void actualizeazaCos(valori.localitate);

    setInLucru(true);
    const intrare: IntrareComanda = {
      ...completat,
      cheie: cheieComanda(rezumat(JSON.stringify([cos.linii, verificat.date.telefon, completat.data, completat.interval, completat.strada]))),
      linii: cos.linii,
      total: date.totalCuLivrare,
      control,
      limba,
      atribuire: atribuireCurenta() ?? undefined,
    };
    let raspuns: RaspunsComanda;
    try {
      raspuns = await trimiteComanda(intrare);
    } catch {
      setInLucru(false);
      return setRefuz({ cod: "retea", detalii: "" });
    }
    if (raspuns.ok) {
      marcheazaComanda(raspuns.cheie);
      inceputa.current = "";
      setTrimisa(true);
      try {
        localStorage.removeItem(CHEIE_COMANDA);
      } catch {
        // rămâne o cheie folosită: serverul ar întoarce aceeași comandă
      }
      golesteCos();
      router.push(localizeaza(`${rute.confirmare.cale}?c=${raspuns.cheie}`, limba));
      return;
    }
    setInLucru(false);
    if (raspuns.erori) return arataErori(raspuns.erori);
    setRefuz(raspuns.refuz ?? { cod: "general", detalii: "" });
    if (raspuns.refuz && refacCosul.includes(raspuns.refuz.cod)) void actualizeazaCos(valori.localitate);
  }

  if (trimisa) {
    return (
      <p role="status" className="flex items-center gap-3 rounded-card bg-fundal-succes p-5 font-bold text-succes">
        <Iconita nume="bifa" className="size-6" />
        {t.seDeschide}
      </p>
    );
  }
  if (!inBrowser) return <Incarcare eticheta={t.seIncarca} />;
  if (!cos.linii.length) {
    return (
      <>
        {refuz && (
          <p role="alert" className="rounded-camp bg-fundal-avertizare px-4 py-3 font-bold">
            {t.refuz[refuz.cod].replace("{detalii}", () => refuz.detalii)}
          </p>
        )}
        <StareGoala
          className="rounded-panou bg-suprafata"
          titlu={texte.cos.gol.titlu}
          text={texte.cos.gol.text}
          actiune={
            <Buton href={rute.produse.cale} iconitaDupa="sageata">
              {texte.cos.gol.actiune}
            </Buton>
          }
        />
      </>
    );
  }

  const lei = (bani: number) => `${formatLei(bani)} ${texte.moneda}`;
  const livrareStiuta = date?.livrare ?? null;
  const total = date ? (livrareStiuta === null ? date.total : date.totalCuLivrare) : cos.total;
  const subMinim = date && date.comandaMinima > date.produse;
  const mesajRefuz =
    refuz && t.refuz[refuz.cod].replace("{detalii}", () => (refuz.cod === "comandaMinima" ? formatLei(Number(refuz.detalii)) : refuz.detalii));
  const gresite = Object.keys(erori).length > 0;

  /** Rândurile și totalurile: în dreapta pe ecran lat, sus și lângă buton pe telefon. */
  const sume = date && (
    <dl aria-busy={!laZi} className="space-y-2 tabular-nums">
      <div className="flex justify-between gap-4">
        <dt>{t.subtotal}</dt>
        <dd className="whitespace-nowrap">{lei(date.subtotal)}</dd>
      </div>
      {date.reducere > 0 && (
        <div className="flex justify-between gap-4 text-succes">
          <dt>{t.reducere}</dt>
          <dd className="whitespace-nowrap">−{lei(date.reducere)}</dd>
        </div>
      )}
      {date.garantii > 0 && (
        <div className="flex justify-between gap-4">
          <dt>{t.garantie}</dt>
          <dd className="whitespace-nowrap">{lei(date.garantii)}</dd>
        </div>
      )}
      <div className="flex justify-between gap-4">
        <dt>{t.livrare}</dt>
        <dd data-livrare className="text-right">
          {livrareStiuta === null ? t.livrareDupaAdresa : livrareStiuta === 0 ? t.livrareGratuita : lei(livrareStiuta)}
        </dd>
      </div>
      <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-3">
        <dt className="font-bold">{livrareStiuta === null ? t.totalFaraLivrare : t.total}</dt>
        <dd data-total className="font-titlu text-3xl whitespace-nowrap">
          {lei(total)}
        </dd>
      </div>
    </dl>
  );

  const randuri = date && (
    <ul className="space-y-3">
      {date.linii.map((l) => (
        <li key={l.slug} className="flex items-center gap-3">
          <span className="h-14 w-11 shrink-0 overflow-hidden rounded-camp bg-spuma [&>img]:size-full [&>img]:object-cover">
            <ImagineProdus imagine={l.imagine} nume={texte.fotografie.replace("{nume}", () => l.nume)} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block leading-snug font-semibold">
              {l.cantitate} × {l.nume}
            </span>
            <span className="block text-sm">{formatMarime(l.volumMl, l.unitati, texte)}</span>
          </span>
          <span className="whitespace-nowrap tabular-nums">{lei(l.total)}</span>
        </li>
      ))}
    </ul>
  );

  const prag = date?.livrareGratuita ? 0 : date?.prag?.suma;
  const sumar = (
    <>
      {detalii.stare === "eroare" && (
        <StareEroare
          titlu={texte.cos.eroare.titlu}
          text={texte.cos.eroare.text}
          actiune={
            <Buton varianta="secundar" marime="mic" iconita="repeta" onClick={() => void actualizeazaCos(valori.localitate)}>
              {texte.cos.eroare.actiune}
            </Buton>
          }
        />
      )}
      {(detalii.avis.limitate.length > 0 || detalii.avis.scoase) && (
        <p role="status" className="rounded-camp bg-fundal-avertizare px-4 py-3 text-sm font-bold">
          {detalii.avis.limitate.length
            ? t.refuz.stoc.replace("{detalii}", () => detalii.avis.limitate.join(", "))
            : t.refuz.produs}
        </p>
      )}
      {!date && detalii.stare !== "eroare" && <Incarcare eticheta={texte.cos.seIncarca} />}
      {randuri}
      {date && prag !== undefined && (
        <BaraLivrare
          subtotal={date.produse}
          prag={prag}
          texte={!date.livrareGratuita && date.prag?.zona ? { ...texte.livrare, pana: `${date.prag.zona}: ${texte.livrare.pana}` } : texte.livrare}
        />
      )}
      {sume}
      {date?.linii.some((l) => l.esteTest) && <p className="text-sm">{t.deTest}</p>}
      <Link href={rute.cos.cale} className="inline-flex min-h-11 items-center gap-2 font-bold text-primary underline underline-offset-4">
        {t.modifica}
      </Link>
    </>
  );

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
      {/* pe telefon: un rând cu totalul, care se desface */}
      <details data-sumar-scurt className="group rounded-card bg-nisip lg:hidden">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 [&::-webkit-details-marker]:hidden">
          <Iconita nume="cos" className="size-5 text-primary" />
          <span className="flex-1 font-bold">{t.sumar}</span>
          <span className="whitespace-nowrap tabular-nums">
            {t.sumarScurt.replace("{n}", String(bucati(cos))).replace("{suma}", formatLei(total))}
          </span>
          <Iconita nume="chevron-jos" className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="space-y-4 border-t p-4">{sumar}</div>
      </details>

      <form ref={formular} noValidate onSubmit={trimite} className="min-w-0 pl-4">
        <p className="-ml-4 mb-6 text-sm">{t.obligatoriu}</p>
        <Pas numar={1} titlu={t.cine}>
          <Comutator
            legenda={t.cine}
            nume="persoana"
            implicit={valori.persoana}
            optiuni={[
              { valoare: "fizica", eticheta: t.persoana },
              { valoare: "companie", eticheta: t.companie },
            ]}
            laSchimbare={(v) => schimba("persoana", v)}
          />
          {firma && (
            <div data-firma className="space-y-4 rounded-card bg-fundal-adanc p-4 sm:p-5">
              <Camp eticheta={t.denumire} {...camp("denumire")} autoComplete="organization" required maxLength={150} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Camp eticheta={t.idno} ajutor={t.idnoAjutor} {...camp("idno")} inputMode="numeric" required maxLength={13} />
                <Camp eticheta={t.codTva} ajutor={t.codTvaAjutor} {...camp("codTva")} maxLength={15} />
              </div>
              <Camp eticheta={t.adresaJuridica} {...camp("adresaJuridica")} maxLength={200} />
              <p className="flex items-center gap-2 text-sm font-bold">
                <Iconita nume="document" className="size-4 text-primary" />
                {t.factura}
              </p>
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Camp eticheta={firma ? t.numeFirma : t.nume} {...camp("nume")} autoComplete="name" required maxLength={80} />
            <Camp
              eticheta={t.telefon}
              ajutor={t.telefonAjutor}
              {...camp("telefon")}
              type="tel"
              autoComplete="tel"
              required
              maxLength={20}
            />
          </div>
          <Camp
            eticheta={t.email}
            ajutor={firma ? t.emailFirma : emailActiv ? t.emailAjutor : t.emailOptional}
            {...camp("email")}
            type="email"
            autoComplete="email"
            required={firma}
            maxLength={200}
          />
        </Pas>

        <Pas numar={2} titlu={t.unde}>
          <CampLista eticheta={t.localitate} ajutor={t.altaLocalitate} {...camp("localitate")} autoComplete="address-level2" required>
            <option value="">{t.alegeLocalitatea}</option>
            {localitati.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </CampLista>
          <Camp eticheta={t.strada} {...camp("strada")} autoComplete="street-address" required maxLength={200} />
          <Camp eticheta={t.detalii} ajutor={t.detaliiAjutor} {...camp("detalii")} maxLength={300} />
        </Pas>

        <Pas numar={3} titlu={t.cand}>
          {!zona ? (
            <p data-fara-zile className="flex items-start gap-3 rounded-card bg-fundal-adanc p-4">
              <Iconita nume="calendar" className="mt-1 size-5 shrink-0 text-primary" />
              {t.alegeIntaiLocalitatea}
            </p>
          ) : !ziua ? (
            <p className="rounded-card bg-fundal-avertizare p-4 font-bold">{t.faraZile}</p>
          ) : (
            <>
              <fieldset>
                <legend className="mb-2 text-sm font-bold">{t.zi}</legend>
                <div className="grid grid-cols-4 gap-2">
                  {zile.map((z) => (
                    <ZiCalendar key={z.data} data={z.data} ales={z.data === ziua.data} laAlegere={(v) => schimba("data", v)} />
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 text-sm font-bold">{t.interval}</legend>
                <div className="flex flex-wrap gap-2">
                  {ziua.intervale.map((i) => (
                    <OraLivrare key={i} interval={i} ales={i === interval} laAlegere={(v) => schimba("interval", v)} />
                  ))}
                </div>
              </fieldset>
            </>
          )}
          {(erori.data || erori.interval) && !erori.localitate && (
            <p role="alert" className="text-sm font-bold text-eroare">
              {t.erori[erori.data ?? erori.interval!]}
            </p>
          )}
        </Pas>

        <Pas numar={4} titlu={t.plataTitlu}>
          <fieldset>
            <legend className="sr-only">{t.plataTitlu}</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {metode.map((m) => (
                <MetodaPlataAlegere key={m} valoare={m} {...t.plata[m]} ales={m === plata} laAlegere={(v) => schimba("plata", v)} />
              ))}
            </div>
            {erori.plata && (
              <p role="alert" className="mt-2 text-sm font-bold text-eroare">
                {t.erori.plata}
              </p>
            )}
          </fieldset>

          {/* capcană pentru roboți: un om nu o vede și nu ajunge la ea cu tastatura */}
          <div aria-hidden className="absolute -left-[999rem]">
            <label>
              {t.control}
              <input type="text" name="nu_completa" tabIndex={-1} autoComplete="off" value={control} onChange={(e) => setControl(e.target.value)} />
            </label>
          </div>

          <div className="space-y-4 border-t border-ink pt-5">
            <div className="lg:hidden">{sume}</div>
            {subMinim && date.zona && (
              <p role="status" className="rounded-camp bg-fundal-avertizare px-4 py-3 font-bold">
                {t.minim.replace("{zona}", () => date.zona!).replace("{suma}", formatLei(date.comandaMinima))}
              </p>
            )}
            {(mesajRefuz || gresite) && (
              <p role="alert" className="flex items-start gap-3 rounded-camp bg-fundal-eroare px-4 py-3 font-bold text-eroare">
                <Iconita nume="atentie" className="mt-1 size-5 shrink-0" />
                {mesajRefuz || t.gresite}
              </p>
            )}
            <Buton
              type="submit"
              varianta="cumpara"
              marime="mare"
              className="w-full px-4! text-base! sm:px-8! sm:text-lg!"
              incarca={inLucru}
              textIncarcare={t.seTrimite}
              iconitaDupa="sageata"
            >
              {livrareStiuta === null || !laZi ? t.trimiteFaraSuma : t.trimite.replace("{suma}", formatLei(total))}
            </Buton>
            <p className="text-sm">
              {t.date}{" "}
              <Link href={rute.confidentialitate.cale} className="text-primary underline underline-offset-2">
                {t.politica}
              </Link>
              . {t.acceptTermeni}{" "}
              <Link href={rute.termeni.cale} className="text-primary underline underline-offset-2">
                {t.termeni}
              </Link>
              .
            </p>
          </div>
        </Pas>
      </form>

      <aside aria-labelledby="comanda-sumar" className="hidden min-w-0 space-y-5 rounded-panou bg-nisip p-8 lg:sticky lg:top-28 lg:block">
        <h2 id="comanda-sumar" className="text-2xl">
          {t.sumar}
        </h2>
        {sumar}
      </aside>
    </div>
  );
}
