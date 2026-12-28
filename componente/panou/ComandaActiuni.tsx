"use client";
/** Trecerea comenzii în starea următoare și starea plății. */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { schimbaStareaComenzii, schimbaStareaPlatii } from "@/app/(panou)/actiuni";
import { Confirmare } from "@/componente/panou/Confirmare";
import { Buton } from "@/componente/ui/Buton";
import { Camp } from "@/componente/ui/Camp";
import { useToast } from "@/componente/ui/Toast";
import { panou as t } from "@/dictionare/panou";

type Stare = keyof typeof t.comenzi.actiuni;

export function ComandaActiuni({ id, urmatoare, starePlata }: { id: string; urmatoare: string[]; starePlata: string }) {
  const router = useRouter();
  const arata = useToast();
  const [nota, setNota] = useState("");
  const [inLucru, porneste] = useTransition();

  function ruleaza(lucru: () => Promise<{ ok: true } | { ok: false; mesaj: string }>) {
    porneste(async () => {
      const raspuns = await lucru();
      if (!raspuns.ok) {
        arata({ ton: "eroare", titlu: raspuns.mesaj });
      } else {
        setNota("");
        arata({ ton: "succes", titlu: t.comenzi.stareSchimbata });
      }
      router.refresh();
    });
  }

  const stari = urmatoare as Stare[];
  const platit = starePlata === "PLATITA";

  return (
    <div className="space-y-4">
      {stari.length > 0 && (
        <>
          <Camp eticheta={t.comenzi.nota} value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} />
          {stari.includes("ANULATA") && <p className="text-sm text-ink-slab">{t.comenzi.anulareExplicatie}</p>}
          {stari.includes("RETURNATA") && <p className="text-sm text-ink-slab">{t.comenzi.returExplicatie}</p>}
          <div className="flex flex-wrap items-center gap-3">
            {stari.map((stare) =>
              stare === "ANULATA" ? (
                <Confirmare
                  key={stare}
                  text={t.comenzi.actiuni[stare]}
                  confirma={t.comenzi.actiuni[stare]}
                  incarca={inLucru}
                  laConfirmare={() => ruleaza(() => schimbaStareaComenzii(id, stare, nota))}
                />
              ) : (
                <Buton
                  key={stare}
                  varianta={stare === "RETURNATA" ? "secundar" : "principal"}
                  marime="mic"
                  incarca={inLucru}
                  onClick={() => ruleaza(() => schimbaStareaComenzii(id, stare, nota))}
                >
                  {t.comenzi.actiuni[stare]}
                </Buton>
              ),
            )}
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-3 border-t pt-4">
        <Buton varianta="secundar" marime="mic" incarca={inLucru} onClick={() => ruleaza(() => schimbaStareaPlatii(id, platit ? "NEPLATITA" : "PLATITA"))}>
          {platit ? t.comenzi.marcheazaNeplatita : t.comenzi.marcheazaPlatita}
        </Buton>
        {platit && (
          <Confirmare
            text={t.comenzi.marcheazaRambursata}
            confirma={t.comenzi.marcheazaRambursata}
            incarca={inLucru}
            laConfirmare={() => ruleaza(() => schimbaStareaPlatii(id, "RAMBURSATA"))}
          />
        )}
      </div>
    </div>
  );
}
