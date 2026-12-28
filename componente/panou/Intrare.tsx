"use client";
/** Intrarea în doi pași: parola, apoi codul din aplicație. */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { intra, verificaCodul } from "@/app/(panou)/actiuni-cont";
import { Buton } from "@/componente/ui/Buton";
import { Camp } from "@/componente/ui/Camp";
import { panou as t } from "@/dictionare/panou";

export function Intrare() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [parola, setParola] = useState("");
  const [cod, setCod] = useState("");
  const [pas, setPas] = useState<"parola" | "cod">("parola");
  const [eroare, setEroare] = useState("");
  const [inLucru, porneste] = useTransition();

  const gata = () => {
    setParola("");
    setCod("");
    setPas("parola");
    router.push("/panou");
    router.refresh();
  };

  function trimite(e: React.FormEvent) {
    e.preventDefault();
    porneste(async () => {
      if (pas === "parola") {
        const raspuns = await intra(email, parola);
        if (!raspuns.ok) return setEroare(raspuns.mesaj);
        setEroare("");
        if (raspuns.cod) return setPas("cod");
      } else {
        const raspuns = await verificaCodul(cod);
        if (!raspuns.ok) return setEroare(raspuns.mesaj);
        setEroare("");
      }
      gata();
    });
  }

  return (
    <form noValidate onSubmit={trimite} className="space-y-4">
      {pas === "parola" ? (
        <>
          <Camp eticheta={t.intrare.email} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Camp eticheta={t.intrare.parola} type="password" autoComplete="current-password" value={parola} onChange={(e) => setParola(e.target.value)} />
        </>
      ) : (
        <Camp
          eticheta={t.intrare.cod}
          ajutor={t.intrare.codAjutor}
          autoFocus
          autoComplete="one-time-code"
          value={cod}
          onChange={(e) => setCod(e.target.value)}
        />
      )}
      {eroare && (
        <p role="alert" className="text-sm font-bold text-eroare">
          {eroare}
        </p>
      )}
      <Buton type="submit" incarca={inLucru} textIncarcare={t.intrare.seIntra} className="w-full">
        {pas === "parola" ? t.intrare.intra : t.intrare.verifica}
      </Buton>
      {pas === "cod" ? (
        <Buton
          varianta="discret"
          marime="mic"
          onClick={() => {
            setPas("parola");
            setCod("");
            setEroare("");
          }}
        >
          {t.intrare.altCont}
        </Buton>
      ) : (
        <p className="text-sm text-ink-slab">{t.intrare.uitat}</p>
      )}
    </form>
  );
}
