"use client";

/**
 * Sertarul legat de coșul din browser. Legăturile spre coș rămân legături spre
 * /cos (merg și fără JavaScript, și într-o filă nouă); cu produse în coș, un
 * clic simplu deschide sertarul în loc să schimbe pagina.
 */
import { useEffect, useState } from "react";
import { Recomandare } from "@/componente/cos/Recomandare";
import type { TexteCos } from "@/componente/cos/texte";
import { useRanduriCos } from "@/componente/cos/folosesteCos";
import { SertarCos } from "@/componente/magazin/SertarCos";
import { rute } from "@/config/rute";
import { actualizeazaCos, cheieDetalii } from "@/lib/cos/depozit";

export function CosSertar({ texte }: { texte: TexteCos }) {
  const [deschis, setDeschis] = useState(false);
  const { cos, detalii, randuri, schimba, sterge } = useRanduriCos(texte.linie);
  const plin = cos.linii.length > 0;

  useEffect(() => {
    const clic = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!plin || !(e.target as Element).closest?.("a[data-deschide-cos]")) return;
      // în faza de capturare, ca legătura Next.js să vadă clicul deja oprit
      e.preventDefault();
      setDeschis(true);
      // sumele se cer din nou la fiecare deschidere: prețul și stocul se pot fi schimbat
      void actualizeazaCos();
    };
    document.addEventListener("click", clic, true);
    return () => document.removeEventListener("click", clic, true);
  }, [plin]);

  // altă filă a schimbat coșul cât sertarul e deschis
  const cheie = cheieDetalii(cos.linii);
  const vechi = deschis && plin && detalii.stare === "gata" && detalii.pentru !== cheie;
  useEffect(() => {
    if (vechi) void actualizeazaCos();
  }, [vechi]);

  const date = detalii.date;
  const stare = !plin ? "gata" : detalii.stare === "eroare" ? "eroare" : date && randuri.length ? "gata" : "incarcare";
  const prag = date?.livrareGratuita ? 0 : date?.prag?.suma;
  const avis = [
    detalii.avis.limitate.length ? texte.sertar.limitat.replace("{nume}", () => detalii.avis.limitate.join(", ")) : null,
    detalii.avis.scoase ? texte.sertar.scoase : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    // un link din sertar duce în altă parte: sertarul nu rămâne deschis peste pagină
    <div onClick={(e) => (e.target as Element).closest("a[href]") && setDeschis(false)}>
      <SertarCos
        deschis={deschis}
        laInchidere={() => setDeschis(false)}
        stare={stare}
        linii={randuri}
        subtotal={date?.produse ?? 0}
        reducere={date?.reducere}
        garantii={date?.garantii}
        avis={avis}
        pragGratuit={plin ? prag : undefined}
        zonaPrag={date?.livrareGratuita ? null : date?.prag?.zona}
        hrefComanda={rute.comanda.cale}
        hrefProduse={rute.produse.cale}
        laCantitate={schimba}
        laStergere={sterge}
        laReincercare={() => void actualizeazaCos()}
        recomandare={date?.recomandare ? <Recomandare key={date.recomandare.slug} produs={date.recomandare} texte={texte.recomandare} /> : undefined}
        texte={texte.sertar}
      />
    </div>
  );
}
