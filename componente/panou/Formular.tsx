"use client";
/** Formularul de adăugare și modificare, comun tuturor secțiunilor. */
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { salveazaDocument, stergeDocument } from "@/app/(panou)/actiuni";
import { CampFormular, GrilaCampuri } from "@/componente/panou/CampFormular";
import { Confirmare } from "@/componente/panou/Confirmare";
import { Caseta } from "@/componente/panou/Pagina";
import { Buton } from "@/componente/ui/Buton";
import { useToast } from "@/componente/ui/Toast";
import { panou as t } from "@/dictionare/panou";
import { esteVizibil, type Optiune, type SectiuneFormular, type SursaOptiuni, type Valoare, type Valori } from "@/lib/panou/tipuri";
import { faSlug } from "@/lib/slug";

export function Formular({
  sectiune,
  id,
  sectiuni,
  optiuni,
  valori: initiale,
  editabile,
  poateSterge,
}: {
  sectiune: string;
  id: string | null;
  sectiuni: SectiuneFormular[];
  optiuni: Partial<Record<SursaOptiuni, Optiune[]>>;
  valori: Valori;
  editabile: string[];
  poateSterge: boolean;
}) {
  const router = useRouter();
  const arata = useToast();
  const [valori, setValori] = useState(initiale);
  const [erori, setErori] = useState<Record<string, string>>({});
  const [mesaj, setMesaj] = useState("");
  const [inLucru, porneste] = useTransition();
  /** Adresa se completează singură din nume până când e scrisă de mână. */
  const slugScris = useRef(false);
  const campSlug = sectiuni.flatMap((s) => s.campuri).find((c) => c.tip === "slug");

  function schimba(nume: string, valoare: Valoare) {
    if (campSlug && nume === campSlug.nume) slugScris.current = true;
    setValori((v) => {
      const noi = { ...v, [nume]: valoare };
      if (id === null && campSlug?.tip === "slug" && nume === campSlug.sursa && !slugScris.current) {
        noi[campSlug.nume] = faSlug(String(valoare));
      }
      return noi;
    });
  }

  function salveaza(eveniment: React.FormEvent<HTMLFormElement>) {
    eveniment.preventDefault();
    // altfel documentul s-ar salva fără fișierul care încă se încarcă
    if (eveniment.currentTarget.querySelector("[data-incarca]")) {
      arata({ ton: "info", titlu: t.campuri.seIncarca });
      return;
    }
    setMesaj("");
    porneste(async () => {
      const raspuns = await salveazaDocument(sectiune, id, valori, initiale);
      if (!raspuns.ok) {
        setErori(raspuns.erori ?? {});
        setMesaj(raspuns.mesaj);
        arata({ ton: "eroare", titlu: raspuns.mesaj });
        return;
      }
      setErori({});
      arata({ ton: "succes", titlu: id ? t.comun.salvat : t.comun.creat });
      if (id === null) {
        // pagina „nou” rămâne montată: următoarea adăugare pornește de la zero
        setValori(initiale);
        slugScris.current = false;
        router.push(`/panou/${sectiune}/${raspuns.id}`);
      } else {
        router.refresh();
      }
    });
  }

  function sterge() {
    porneste(async () => {
      const raspuns = await stergeDocument(sectiune, id!);
      if (!raspuns.ok) {
        setMesaj(raspuns.mesaj);
        arata({ ton: "eroare", titlu: raspuns.mesaj });
        return;
      }
      arata({ ton: "succes", titlu: t.comun.sters });
      router.push(`/panou/${sectiune}`);
    });
  }

  const comune = { erori, optiuni, toate: valori, inregistrare: { sectiune, id } };
  const doarCitire = editabile.length === 0;

  return (
    <form onSubmit={salveaza} noValidate className="space-y-5">
      {doarCitire && <p className="rounded-camp bg-fundal-avertizare px-4 py-3">{t.comun.doarCitire}</p>}

      {sectiuni.map((s) => {
        const vizibile = s.campuri.filter((c) => esteVizibil(c, valori));
        if (!vizibile.length) return null;
        const blocate = !doarCitire && vizibile.some((c) => !editabile.includes(c.nume));
        const unul = vizibile.length === 1 && ["seo", "imagini", "grup"].includes(vizibile[0].tip) ? vizibile[0] : null;
        return (
          <Caseta key={s.titlu} titlu={s.titlu} ajutor={s.ajutor}>
            {blocate && <p className="mb-4 text-sm text-ink-slab">{t.comun.campBlocat}</p>}
            {unul ? (
              <CampFormular
                {...comune}
                camp={unul}
                cale={unul.nume}
                valoare={valori[unul.nume]}
                dezactivat={!editabile.includes(unul.nume)}
                schimba={(v) => schimba(unul.nume, v)}
              />
            ) : (
              <GrilaCampuri
                {...comune}
                campuri={s.campuri}
                valori={valori}
                prefix=""
                blocat={(c) => !editabile.includes(c.nume)}
                schimba={schimba}
              />
            )}
          </Caseta>
        );
      })}

      {(!doarCitire || poateSterge) && (
        <div className="sticky bottom-0 z-10 -mx-4 space-y-2 border-t bg-suprafata px-4 py-3 sm:mx-0 sm:rounded-card sm:border">
          {mesaj && (
            <p role="alert" className="text-sm font-bold text-eroare">
              {mesaj}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {!doarCitire && (
              <Buton type="submit" incarca={inLucru} textIncarcare={t.comun.seSalveaza}>
                {id ? t.comun.salveaza : t.comun.adauga}
              </Buton>
            )}
            {poateSterge && id && <Confirmare text={t.comun.sterge} confirma={t.comun.confirmaStergerea} incarca={inLucru} laConfirmare={sterge} />}
          </div>
        </div>
      )}
    </form>
  );
}
