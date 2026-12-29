"use client";
/** Un câmp al formularului din panou, după tipul din descriere. */
import { useEffect, useState } from "react";
import { previzualizeazaSeo } from "@/app/(panou)/actiuni";
import { Unealta, Unelte } from "@/componente/panou/Unelte";
import { ImagineIncarcata, IncarcaFisier } from "@/componente/panou/Incarcare";
import { Bifa, Camp, CampLista, CampText } from "@/componente/ui/Camp";
import { Iconita } from "@/componente/ui/Iconita";
import { site } from "@/config/site";
import { panou as t } from "@/dictionare/panou";
import {
  esteVizibil,
  valoriGoale,
  type Camp as Descriere,
  type Imagine,
  type Optiune,
  type SursaOptiuni,
  type Valoare,
  type Valori,
} from "@/lib/panou/tipuri";
import { cx } from "@/lib/cx";

export type Comune = {
  erori: Record<string, string>;
  optiuni: Partial<Record<SursaOptiuni, Optiune[]>>;
  /** Toate valorile formularului și documentul lor, pentru previzualizarea din Google. */
  toate: Valori;
  inregistrare?: { sectiune: string; id: string | null };
};

type Proprietati = Comune & {
  camp: Descriere;
  cale: string;
  valoare: Valoare;
  dezactivat: boolean;
  schimba: (valoare: Valoare) => void;
};

const muta = <T,>(lista: T[], i: number, pas: number) => {
  const noua = [...lista];
  [noua[i], noua[i + pas]] = [noua[i + pas], noua[i]];
  return noua;
};

function Eroare({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p className="flex items-start gap-2 text-sm font-bold text-eroare">
      <Iconita nume="atentie" className="mt-1 size-4" />
      {text}
    </p>
  );
}

function Legenda({ camp }: { camp: Descriere }) {
  return (
    <>
      <legend className="text-sm font-bold">
        {camp.eticheta}
        {camp.obligatoriu && (
          <span aria-hidden="true" className="text-eroare">
            {" "}
            *
          </span>
        )}
      </legend>
      {camp.ajutor && <p className="text-sm text-ink-slab">{camp.ajutor}</p>}
    </>
  );
}

/** Câmpurile unui obiect (rând de listă, grup), pe două coloane. */
export function GrilaCampuri({
  campuri,
  valori,
  prefix,
  blocat,
  schimba,
  ...comune
}: Comune & {
  campuri: Descriere[];
  valori: Valori;
  prefix: string;
  blocat: (camp: Descriere) => boolean;
  schimba: (nume: string, valoare: Valoare) => void;
}) {
  return (
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      {campuri
        .filter((camp) => esteVizibil(camp, valori))
        .map((camp) => (
          <div key={camp.nume} className={cx("min-w-0", !camp.scurt && "sm:col-span-2")}>
            <CampFormular
              {...comune}
              camp={camp}
              cale={prefix + camp.nume}
              valoare={valori[camp.nume]}
              dezactivat={blocat(camp)}
              schimba={(v) => schimba(camp.nume, v)}
            />
          </div>
        ))}
    </div>
  );
}

export function CampFormular({ camp, cale, valoare, dezactivat, schimba, erori, optiuni, toate, inregistrare }: Proprietati) {
  const eroare = erori[cale];
  const ajutor = camp.ajutor;
  const comun = { eticheta: camp.eticheta, ajutor, eroare, disabled: dezactivat, required: camp.obligatoriu };
  const text = typeof valoare === "string" ? valoare : "";

  switch (camp.tip) {
    case "text":
      return <Camp {...comun} value={text} maxLength={camp.maxim ?? 300} onChange={(e) => schimba(e.target.value)} />;
    case "slug":
      return (
        <div className="space-y-2">
          <Camp {...comun} value={text} maxLength={80} autoCapitalize="none" spellCheck={false} onChange={(e) => schimba(e.target.value)} />
          <p className="text-sm break-all text-ink-slab">{`${site.domeniu.principal}${camp.prefix}${text}`}</p>
        </div>
      );
    case "textLung":
      return <CampText {...comun} rows={camp.randuri ?? 4} value={text} onChange={(e) => schimba(e.target.value)} />;
    case "textLista":
      return <CampText {...comun} rows={4} value={text} onChange={(e) => schimba(e.target.value)} />;
    case "bani":
    case "numar":
      return <Camp {...comun} inputMode="decimal" value={text} onChange={(e) => schimba(e.target.value)} />;
    case "intreg":
      return <Camp {...comun} inputMode="numeric" value={text} onChange={(e) => schimba(e.target.value)} />;
    case "dataOra":
      return <Camp {...comun} type="datetime-local" value={text} onChange={(e) => schimba(e.target.value)} />;
    case "data":
      return <Camp {...comun} type="date" value={text} onChange={(e) => schimba(e.target.value)} />;
    case "bifa":
      return (
        <div>
          <Bifa eticheta={camp.eticheta} eroare={eroare} disabled={dezactivat} checked={valoare === true} onChange={(e) => schimba(e.target.checked)} />
          {ajutor && <p className="pl-8 text-sm text-ink-slab">{ajutor}</p>}
        </div>
      );
    case "alegere": {
      const lista = Array.isArray(camp.optiuni) ? camp.optiuni : (optiuni[camp.optiuni] ?? []);
      return (
        <CampLista {...comun} value={text} onChange={(e) => schimba(e.target.value)}>
          {(!camp.obligatoriu || !text) && <option value="">{camp.obligatoriu ? t.comun.alege : t.comun.fara}</option>}
          {lista.map((o) => (
            <option key={o.valoare} value={o.valoare}>
              {o.eticheta}
            </option>
          ))}
        </CampLista>
      );
    }
    case "alegeri": {
      const lista = Array.isArray(camp.optiuni) ? camp.optiuni : (optiuni[camp.optiuni] ?? []);
      const alese = (valoare as string[]) ?? [];
      return (
        <fieldset disabled={dezactivat} className="space-y-2">
          <Legenda camp={camp} />
          <div className="grid max-h-64 gap-x-4 overflow-y-auto rounded-camp border px-3 sm:grid-cols-2">
            {lista.map((o) => (
              <Bifa
                key={o.valoare}
                eticheta={o.eticheta}
                checked={alese.includes(o.valoare)}
                onChange={(e) => schimba(e.target.checked ? [...alese, o.valoare] : alese.filter((v) => v !== o.valoare))}
              />
            ))}
          </div>
          <Eroare text={eroare} />
        </fieldset>
      );
    }
    case "zile": {
      const alese = (valoare as number[]) ?? [];
      return (
        <fieldset disabled={dezactivat} className="space-y-2">
          <Legenda camp={camp} />
          <div className="flex flex-wrap gap-x-4">
            {t.zona.zileScurte.map((zi, i) => (
              <Bifa
                key={zi}
                eticheta={zi}
                checked={alese.includes(i + 1)}
                onChange={(e) => schimba(e.target.checked ? [...alese, i + 1] : alese.filter((v) => v !== i + 1))}
              />
            ))}
          </div>
          <Eroare text={eroare} />
        </fieldset>
      );
    }
    case "imagine": {
      const imagine = valoare as Imagine | null;
      return (
        <fieldset className="space-y-2">
          <Legenda camp={camp} />
          {ajutor && <p className="text-sm text-ink-slab">{ajutor}</p>}
          {imagine && (
            <ImagineIncarcata
              imagine={imagine}
              eroare={erori[`${cale}.alt`]}
              dezactivat={dezactivat}
              schimba={schimba}
              unelte={<Unealta iconita="sterge" text={t.campuri.elimina} dezactivat={dezactivat} apasa={() => schimba(null)} />}
            />
          )}
          <IncarcaFisier
            dosar={camp.dosar}
            text={t.campuri.adaugaImagine}
            dezactivat={dezactivat}
            laIncarcare={([nou]) => schimba({ cheie: nou.cheie, latime: nou.latime, inaltime: nou.inaltime, alt: "", provizorie: false })}
          />
          <Eroare text={eroare} />
        </fieldset>
      );
    }
    case "imagini": {
      const imagini = (valoare as Imagine[]) ?? [];
      return (
        <fieldset className="space-y-3">
          <Legenda camp={camp} />
          {imagini.map((imagine, i) => (
            <ImagineIncarcata
              key={`${imagine.cheie}-${i}`}
              imagine={imagine}
              eroare={erori[`${cale}.${i}.alt`]}
              dezactivat={dezactivat}
              schimba={(noua) => schimba(imagini.map((v, k) => (k === i ? noua : v)))}
              unelte={
                <>
                  <Unealta iconita="chevron-jos" rotit="rotate-180" text={t.campuri.mutaSus} dezactivat={dezactivat || i === 0} apasa={() => schimba(muta(imagini, i, -1))} />
                  <Unealta iconita="chevron-jos" text={t.campuri.mutaJos} dezactivat={dezactivat || i === imagini.length - 1} apasa={() => schimba(muta(imagini, i, 1))} />
                  <Unealta iconita="sterge" text={t.campuri.elimina} dezactivat={dezactivat} apasa={() => schimba(imagini.filter((_, k) => k !== i))} />
                </>
              }
            />
          ))}
          <IncarcaFisier
            dosar={camp.dosar}
            text={t.campuri.adaugaImagine}
            dezactivat={dezactivat}
            multiplu
            laIncarcare={(noi) =>
              schimba([...imagini, ...noi.map((n) => ({ cheie: n.cheie, latime: n.latime, inaltime: n.inaltime, alt: "", provizorie: false }))])
            }
          />
          <Eroare text={eroare} />
        </fieldset>
      );
    }
    case "document":
      return (
        <fieldset className="space-y-2">
          <Legenda camp={camp} />
          {text && (
            <div className="flex flex-wrap items-center gap-3">
              <a href={`/media/${text}`} target="_blank" rel="noreferrer" className="text-sm break-all text-primary underline">
                {text.split("/").pop()}
              </a>
              <Unelte>
                <Unealta iconita="sterge" text={t.campuri.elimina} dezactivat={dezactivat} apasa={() => schimba("")} />
              </Unelte>
            </div>
          )}
          <IncarcaFisier dosar="documente" text={t.campuri.adaugaDocument} dezactivat={dezactivat} laIncarcare={([nou]) => schimba(nou.cheie)} />
          <Eroare text={eroare} />
        </fieldset>
      );
    case "lista": {
      const randuri = (valoare as Valori[]) ?? [];
      const comune = { erori, optiuni, toate };
      return (
        <fieldset className="space-y-3">
          <Legenda camp={camp} />
          {randuri.map((rand, i) => (
            <div key={i} className="space-y-3 rounded-camp border p-3">
              <GrilaCampuri
                {...comune}
                campuri={camp.campuri}
                valori={rand}
                prefix={`${cale}.${i}.`}
                blocat={() => dezactivat}
                schimba={(nume, v) => schimba(randuri.map((r, k) => (k === i ? { ...r, [nume]: v } : r)))}
              />
              <Unelte>
                <Unealta iconita="sterge" text={t.campuri.elimina} dezactivat={dezactivat} apasa={() => schimba(randuri.filter((_, k) => k !== i))} />
              </Unelte>
            </div>
          ))}
          <button
            type="button"
            disabled={dezactivat}
            onClick={() => schimba([...randuri, valoriGoale(camp.campuri)])}
            className="inline-flex min-h-11 items-center gap-2 rounded-control border border-ink px-4 text-sm font-bold hover:bg-spuma disabled:cursor-not-allowed disabled:border-linie disabled:text-ink-dezactivat"
          >
            <Iconita nume="plus" className="size-4" />
            {t.campuri.adaugaRand}
          </button>
          <Eroare text={eroare} />
        </fieldset>
      );
    }
    case "grup": {
      const obiect = (valoare as Valori) ?? {};
      return (
        <GrilaCampuri
          erori={erori}
          optiuni={optiuni}
          toate={toate}
          campuri={camp.campuri}
          valori={obiect}
          prefix={`${cale}.`}
          blocat={() => dezactivat}
          schimba={(nume, v) => schimba({ ...obiect, [nume]: v })}
        />
      );
    }
    case "seo":
      return <Seo {...{ camp, cale, valoare, dezactivat, schimba, erori, optiuni, toate, inregistrare }} />;
  }
}

/** Textele cu care ar apărea pagina, compuse pe server exact ca pe site. */
function usePrevizualizare(inregistrare: Comune["inregistrare"], toate: Valori) {
  const [rezultat, setRezultat] = useState<{ titlu: string; descriere: string; cale: string } | null>(null);
  const { sectiune, id } = inregistrare ?? {};
  const cheie = JSON.stringify(toate);
  useEffect(() => {
    if (!sectiune) return;
    let anulat = false;
    // după o pauză din scris, nu la fiecare literă
    const amanat = setTimeout(async () => {
      const raspuns = await previzualizeazaSeo(sectiune, id ?? null, JSON.parse(cheie) as Valori);
      if (!anulat && raspuns.ok) setRezultat(raspuns.previzualizare);
    }, 400);
    return () => {
      anulat = true;
      clearTimeout(amanat);
    };
  }, [sectiune, id, cheie]);
  return rezultat;
}

function Seo({ camp, cale, valoare, dezactivat, schimba, erori, toate, inregistrare }: Proprietati) {
  const compus = usePrevizualizare(inregistrare, toate);
  if (camp.tip !== "seo") return null;
  const seo = { titlu: "", descriere: "", imagineOg: "", ...((valoare as Valori) ?? {}) } as Record<string, string>;
  const pune = (cheie: string, v: string) => schimba({ ...seo, [cheie]: v });
  const caractere = (text: string) => t.campuri.caractere.replace("{n}", String(text.length));
  return (
    <div className="space-y-5">
      <Camp
        eticheta={t.campuri.seoTitlu}
        ajutor={`${caractere(seo.titlu)}. ${t.campuri.seoAjutorTitlu}`}
        value={seo.titlu}
        eroare={erori[`${cale}.titlu`]}
        maxLength={200}
        disabled={dezactivat}
        onChange={(e) => pune("titlu", e.target.value)}
      />
      <CampText
        eticheta={t.campuri.seoDescriere}
        ajutor={`${caractere(seo.descriere)}. ${t.campuri.seoAjutorDescriere}`}
        value={seo.descriere}
        eroare={erori[`${cale}.descriere`]}
        rows={3}
        maxLength={400}
        disabled={dezactivat}
        onChange={(e) => pune("descriere", e.target.value)}
      />
      <div className="space-y-2">
        <p className="text-sm font-bold">{t.campuri.seoPrevizualizare}</p>
        <div className="max-w-xl rounded-camp border bg-fundal p-4">
          {compus ? (
            <>
              <p className="truncate text-sm text-ink-slab">{`${site.domeniu.principal}${compus.cale}`}</p>
              <p className="truncate text-lg text-primary">{compus.titlu}</p>
              <p className="line-clamp-2 text-sm text-ink-slab">{compus.descriere}</p>
            </>
          ) : (
            <p className="text-sm text-ink-slab">{t.campuri.seoSeCompune}</p>
          )}
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold">{t.campuri.seoImagine}</legend>
        {seo.imagineOg && (
          <div className="flex flex-wrap items-center gap-3">
            <a href={`/media/${seo.imagineOg}`} target="_blank" rel="noreferrer" className="text-sm break-all text-primary underline">
              {seo.imagineOg.split("/").pop()}
            </a>
            <Unelte>
              <Unealta iconita="sterge" text={t.campuri.elimina} dezactivat={dezactivat} apasa={() => pune("imagineOg", "")} />
            </Unelte>
          </div>
        )}
        <IncarcaFisier dosar="continut" text={t.campuri.adaugaImagine} dezactivat={dezactivat} laIncarcare={([nou]) => pune("imagineOg", nou.cheie)} />
      </fieldset>
    </div>
  );
}
