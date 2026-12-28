"use client";
import { useState, useTransition } from "react";
import { salveazaSetarile } from "@/app/(panou)/actiuni";
import { Caseta } from "@/componente/panou/Pagina";
import { Buton } from "@/componente/ui/Buton";
import { Camp } from "@/componente/ui/Camp";
import { useToast } from "@/componente/ui/Toast";
import { panou as t } from "@/dictionare/panou";

export function Setari(initiale: { litri: string; sursa: string }) {
  const arata = useToast();
  const [f, setF] = useState(initiale);
  const [erori, setErori] = useState<Record<string, string>>({});
  const [inLucru, porneste] = useTransition();

  return (
    <Caseta>
      <form
        noValidate
        className="max-w-lg space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          porneste(async () => {
            const raspuns = await salveazaSetarile(f.litri, f.sursa);
            setErori(raspuns.ok ? {} : (raspuns.erori ?? {}));
            arata(raspuns.ok ? { ton: "succes", titlu: t.comun.salvat } : { ton: "eroare", titlu: raspuns.mesaj });
          });
        }}
      >
        <Camp eticheta={t.setari.litri} inputMode="decimal" value={f.litri} eroare={erori.litri} onChange={(e) => setF({ ...f, litri: e.target.value })} />
        <Camp eticheta={t.setari.sursa} ajutor={t.setari.sursaAjutor} value={f.sursa} eroare={erori.sursa} onChange={(e) => setF({ ...f, sursa: e.target.value })} />
        <Buton type="submit" incarca={inLucru}>
          {t.comun.salveaza}
        </Buton>
      </form>
    </Caseta>
  );
}
