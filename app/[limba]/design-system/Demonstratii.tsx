"use client";

/** Piesele interactive ale paginii de componente, cu date de exemplu. */
import { useState } from "react";
import { AdaugaInCos, type TexteAdauga } from "@/componente/magazin/AdaugaInCos";
import { SertarCos, type LinieSertar, type TexteSertar } from "@/componente/magazin/SertarCos";
import { Buton } from "@/componente/ui/Buton";
import { useToast, type MesajToast } from "@/componente/ui/Toast";
import { rute } from "@/config/rute";

const asteapta = () => new Promise((gata) => setTimeout(gata, 900));

export function DemoAdauga({ texte, inStoc, toast }: { texte: TexteAdauga; inStoc: boolean; toast: MesajToast }) {
  const arata = useToast();
  return (
    <AdaugaInCos
      texte={texte}
      inStoc={inStoc}
      adauga={async () => {
        await asteapta();
        arata(toast);
      }}
    />
  );
}

export function DemoToast({
  succes,
  eroare,
  etichete,
}: {
  succes: MesajToast;
  eroare: MesajToast;
  etichete: { succes: string; eroare: string };
}) {
  const arata = useToast();
  return (
    <div className="flex flex-wrap gap-3">
      <Buton varianta="secundar" iconita="bifa" onClick={() => arata(succes)}>
        {etichete.succes}
      </Buton>
      <Buton varianta="secundar" iconita="atentie" onClick={() => arata(eroare)}>
        {etichete.eroare}
      </Buton>
    </div>
  );
}

type Varianta = "plin" | "gol" | "incarcare" | "eroare";

/** Sertarul în toate stările lui. Totalurile sunt calculate aici numai pentru exemplu. */
export function DemoSertar({
  texte,
  linii,
  etichete,
  pret,
  prag,
}: {
  texte: TexteSertar;
  linii: LinieSertar[];
  etichete: Record<Varianta, string>;
  /** Prețul unei bucăți, în bani, pentru fiecare linie. */
  pret: Record<string, number>;
  prag: number;
}) {
  const [varianta, setVarianta] = useState<Varianta | null>(null);
  const [curente, setCurente] = useState(linii);
  const subtotal = curente.reduce((suma, linie) => suma + linie.total, 0);

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Buton iconita="cos" onClick={() => (setCurente(linii), setVarianta("plin"))}>
          {etichete.plin}
        </Buton>
        {(["gol", "incarcare", "eroare"] as const).map((v) => (
          <Buton key={v} varianta="secundar" onClick={() => setVarianta(v)}>
            {etichete[v]}
          </Buton>
        ))}
      </div>
      <SertarCos
        texte={texte}
        deschis={varianta !== null}
        laInchidere={() => setVarianta(null)}
        stare={varianta === "incarcare" || varianta === "eroare" ? varianta : "gata"}
        linii={varianta === "gol" ? [] : curente}
        subtotal={subtotal}
        pragGratuit={prag}
        hrefComanda={rute.comanda.cale}
        hrefProduse={rute.produse.cale}
        laCantitate={(id, cantitate) =>
          setCurente((lista) => lista.map((l) => (l.id === id ? { ...l, cantitate, total: pret[id] * cantitate } : l)))
        }
        laStergere={(id) => setCurente((lista) => lista.filter((l) => l.id !== id))}
        laReincercare={() => setVarianta("plin")}
      />
    </>
  );
}
