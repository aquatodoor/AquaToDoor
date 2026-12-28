"use client";
/** Comanda luată la telefon. Prețurile nu se scriu aici: le calculează serverul. */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { calculeazaTotal, plaseazaComanda } from "@/app/(panou)/actiuni";
import { Caseta } from "@/componente/panou/Pagina";
import { TotaluriComanda } from "@/componente/panou/TotaluriComanda";
import { Unealta } from "@/componente/panou/Unelte";
import { Buton } from "@/componente/ui/Buton";
import { Camp, CampLista, CampText } from "@/componente/ui/Camp";
import { useToast } from "@/componente/ui/Toast";
import { panou as t } from "@/dictionare/panou";
import type { FormularComanda, OptiuniComanda } from "@/lib/date/comenzi";
import { formatLei } from "@/lib/preturi/format";

type Calcul = React.ComponentProps<typeof TotaluriComanda>;

const linieGoala = { produsId: "", cantitate: "1" };

function formularGol(optiuni: OptiuniComanda): FormularComanda {
  return {
    cheie: "",
    nume: "",
    telefon: "",
    email: "",
    companieId: "",
    localitate: "",
    strada: "",
    detalii: "",
    zonaId: optiuni.zone[0]?.id ?? "",
    data: "",
    interval: "",
    plata: "NUMERAR_LA_LIVRARE",
    observatii: "",
    linii: [linieGoala],
  };
}

export function ComandaNoua({ optiuni }: { optiuni: OptiuniComanda }) {
  const router = useRouter();
  const arata = useToast();
  const [f, setF] = useState(() => formularGol(optiuni));
  const [erori, setErori] = useState<Record<string, string>>({});
  const [calcul, setCalcul] = useState<Calcul | null>(null);
  const [inLucru, porneste] = useTransition();
  const zona = optiuni.zone.find((z) => z.id === f.zonaId);

  function pune(schimbare: Partial<FormularComanda>) {
    setF((v) => ({ ...v, ...schimbare }));
    // totalul arătat nu mai corespunde
    setCalcul(null);
  }

  function esec(raspuns: { mesaj: string; erori?: Record<string, string> }) {
    setErori(raspuns.erori ?? {});
    arata({ ton: "eroare", titlu: raspuns.mesaj });
  }

  function calculeaza() {
    porneste(async () => {
      const raspuns = await calculeazaTotal(f);
      if (!raspuns.ok) return esec(raspuns);
      setErori({});
      setCalcul(raspuns.calcul);
    });
  }

  function trimite(eveniment: React.FormEvent) {
    eveniment.preventDefault();
    // aceeași cheie la o a doua apăsare: serverul nu face două comenzi
    const cheie = f.cheie || crypto.randomUUID();
    setF((v) => ({ ...v, cheie }));
    porneste(async () => {
      const raspuns = await plaseazaComanda({ ...f, cheie });
      if (!raspuns.ok) return esec(raspuns);
      arata({ ton: "succes", titlu: t.comun.creat });
      setF(formularGol(optiuni));
      setCalcul(null);
      setErori({});
      router.push(`/panou/comenzi/${raspuns.id}`);
    });
  }

  const camp = (nume: "nume" | "telefon" | "email" | "localitate" | "strada" | "detalii", eticheta: string, obligatoriu = true, tip = "text") => (
    <Camp
      eticheta={eticheta}
      type={tip}
      required={obligatoriu}
      value={f[nume]}
      eroare={erori[nume]}
      onChange={(e) => pune({ [nume]: e.target.value })}
    />
  );

  return (
    <form onSubmit={trimite} noValidate className="space-y-5">
      {!optiuni.zone.length && <p className="rounded-camp bg-fundal-avertizare px-4 py-3">{t.comenzi.faraZona}</p>}

      <Caseta titlu={t.comenzi.produse}>
        <div className="space-y-3">
          {f.linii.map((linie, i) => (
            <div key={i} className="flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1 basis-56">
                <CampLista
                  eticheta={t.comenzi.produs}
                  value={linie.produsId}
                  onChange={(e) => pune({ linii: f.linii.map((l, k) => (k === i ? { ...l, produsId: e.target.value } : l)) })}
                >
                  <option value="">{t.comun.alege}</option>
                  {optiuni.produse.map((p) => (
                    <option key={p.id} value={p.id}>
                      {`${p.nume} · ${formatLei(p.pret)} ${t.comun.moneda}${p.stoc === null ? "" : ` · ${t.comenzi.peStoc.replace("{n}", String(p.stoc))}`}`}
                    </option>
                  ))}
                </CampLista>
              </div>
              <div className="w-28">
                <Camp
                  eticheta={t.comenzi.cantitate}
                  inputMode="numeric"
                  value={linie.cantitate}
                  onChange={(e) => pune({ linii: f.linii.map((l, k) => (k === i ? { ...l, cantitate: e.target.value } : l)) })}
                />
              </div>
              <Unealta
                iconita="sterge"
                text={t.comenzi.eliminaProdus}
                dezactivat={f.linii.length === 1}
                apasa={() => pune({ linii: f.linii.filter((_, k) => k !== i) })}
              />
            </div>
          ))}
          {erori.linii && (
            <p role="alert" className="text-sm font-bold text-eroare">
              {erori.linii}
            </p>
          )}
          <Buton varianta="secundar" marime="mic" iconita="plus" onClick={() => pune({ linii: [...f.linii, linieGoala] })}>
            {t.comenzi.adaugaProdus}
          </Buton>
        </div>
      </Caseta>

      <Caseta titlu={t.comenzi.client}>
        <div className="grid gap-4 sm:grid-cols-2">
          {camp("nume", t.campuri.nume)}
          {camp("telefon", t.client.telefon, true, "tel")}
          {camp("email", t.client.email, false, "email")}
          {optiuni.companii.length > 0 && (
            <CampLista eticheta={t.comenzi.firmaRegistrata} value={f.companieId} onChange={(e) => pune({ companieId: e.target.value })}>
              <option value="">{t.comun.fara}</option>
              {optiuni.companii.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.denumire}
                </option>
              ))}
            </CampLista>
          )}
        </div>
      </Caseta>

      <Caseta titlu={t.comenzi.livrare}>
        <div className="grid gap-4 sm:grid-cols-2">
          {camp("localitate", t.client.localitate)}
          {camp("strada", t.client.strada)}
          <div className="sm:col-span-2">{camp("detalii", t.client.detalii, false)}</div>
          <CampLista eticheta={t.comenzi.zona} required value={f.zonaId} eroare={erori.zonaId} onChange={(e) => pune({ zonaId: e.target.value, interval: "" })}>
            <option value="">{t.comun.alege}</option>
            {optiuni.zone.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nume}
              </option>
            ))}
          </CampLista>
          <CampLista eticheta={t.comenzi.interval} required value={f.interval} eroare={erori.interval} onChange={(e) => pune({ interval: e.target.value })}>
            <option value="">{t.comun.alege}</option>
            {zona?.intervale.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </CampLista>
          <Camp eticheta={t.comenzi.data} type="date" required min={optiuni.azi} max={optiuni.ultima} value={f.data} eroare={erori.data} onChange={(e) => pune({ data: e.target.value })} />
          <CampLista eticheta={t.comenzi.plata} required value={f.plata} eroare={erori.plata} onChange={(e) => pune({ plata: e.target.value })}>
            {(["NUMERAR_LA_LIVRARE", "CARD_LA_LIVRARE", "TRANSFER"] as const).map((m) => (
              <option key={m} value={m}>
                {t.comenzi.metode[m]}
              </option>
            ))}
          </CampLista>
          <div className="sm:col-span-2">
            <CampText eticheta={t.comenzi.observatii} rows={2} value={f.observatii} onChange={(e) => pune({ observatii: e.target.value })} />
          </div>
        </div>
      </Caseta>

      {calcul && (
        <Caseta titlu={t.comenzi.previzualizare}>
          <TotaluriComanda {...calcul} />
        </Caseta>
      )}

      <div className="flex flex-wrap gap-3">
        <Buton type="submit" incarca={inLucru} textIncarcare={t.comun.seSalveaza}>
          {t.comenzi.plaseaza}
        </Buton>
        <Buton varianta="secundar" incarca={inLucru} textIncarcare={t.comenzi.seCalculeaza} onClick={calculeaza}>
          {t.comenzi.calculeaza}
        </Buton>
      </div>
    </form>
  );
}
