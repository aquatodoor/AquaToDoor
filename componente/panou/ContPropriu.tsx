"use client";
/** Parola proprie și configurarea codului din aplicația de autentificare. */
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { confirmaCodul, incepeCodul, schimbaParolaMea, type PasCod } from "@/app/(panou)/actiuni-cont";
import { Caseta } from "@/componente/panou/Pagina";
import { Buton } from "@/componente/ui/Buton";
import { Camp } from "@/componente/ui/Camp";
import { useToast } from "@/componente/ui/Toast";
import { panou as t } from "@/dictionare/panou";

function Parola() {
  const arata = useToast();
  const [f, setF] = useState({ actuala: "", noua: "", repetata: "" });
  const [eroare, setEroare] = useState("");
  const [inLucru, porneste] = useTransition();

  function trimite(e: React.FormEvent) {
    e.preventDefault();
    if (f.noua !== f.repetata) return setEroare(t.cont.paroleDiferite);
    porneste(async () => {
      const raspuns = await schimbaParolaMea(f.actuala, f.noua);
      if (!raspuns.ok) return setEroare(raspuns.mesaj);
      setEroare("");
      setF({ actuala: "", noua: "", repetata: "" });
      arata({ ton: "succes", titlu: t.cont.parolaSchimbata });
    });
  }

  const camp = (nume: keyof typeof f, eticheta: string, autoComplete: string) => (
    <Camp eticheta={eticheta} type="password" autoComplete={autoComplete} value={f[nume]} onChange={(e) => setF({ ...f, [nume]: e.target.value })} />
  );

  return (
    <Caseta titlu={t.cont.schimbaParola}>
      <form noValidate onSubmit={trimite} className="max-w-sm space-y-4">
        {camp("actuala", t.cont.parolaActuala, "current-password")}
        {camp("noua", t.cont.parolaNoua, "new-password")}
        {camp("repetata", t.cont.parolaRepetata, "new-password")}
        {eroare && (
          <p role="alert" className="text-sm font-bold text-eroare">
            {eroare}
          </p>
        )}
        <Buton type="submit" marime="mic" incarca={inLucru}>
          {t.cont.schimbaParola}
        </Buton>
      </form>
    </Caseta>
  );
}

function CodAplicatie({ are2fa, esteTest }: { are2fa: boolean; esteTest: boolean }) {
  const router = useRouter();
  const arata = useToast();
  const [parola, setParola] = useState("");
  const [pas, setPas] = useState<PasCod | null>(null);
  const [cod, setCod] = useState("");
  const [eroare, setEroare] = useState("");
  const [inLucru, porneste] = useTransition();

  function incepe(e: React.FormEvent) {
    e.preventDefault();
    porneste(async () => {
      const raspuns = await incepeCodul(parola);
      if (!raspuns.ok) return setEroare(raspuns.mesaj);
      setEroare("");
      setParola("");
      setPas(raspuns);
    });
  }

  function confirma(e: React.FormEvent) {
    e.preventDefault();
    porneste(async () => {
      const raspuns = await confirmaCodul(cod);
      if (!raspuns.ok) return setEroare(raspuns.mesaj);
      setPas(null);
      setCod("");
      arata({ ton: "succes", titlu: t.cont.activat });
      router.refresh();
    });
  }

  const mesajEroare = eroare && (
    <p role="alert" className="text-sm font-bold text-eroare">
      {eroare}
    </p>
  );

  return (
    <Caseta titlu={t.cont.titlu2fa} ajutor={t.cont.explicatie2fa}>
      {are2fa ? (
        <p className="rounded-camp bg-fundal-succes px-4 py-3 text-succes">{t.cont.activat}</p>
      ) : pas ? (
        <div className="max-w-md space-y-5">
          <div className="space-y-3">
            <p>{t.cont.pas1}</p>
            <Image src={pas.qr} alt={t.cont.altQr} width={208} height={208} unoptimized className="rounded-camp border" />
            <p className="text-sm">
              {t.cont.manual} <code className="font-bold break-all">{pas.cheie}</code>
            </p>
          </div>
          <div className="space-y-3">
            <p>{t.cont.pas2}</p>
            <ul className="grid grid-cols-2 gap-x-4 rounded-camp bg-fundal p-4 font-mono text-sm">
              {pas.rezerve.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <form noValidate onSubmit={confirma} className="space-y-3">
            <p>{t.cont.pas3}</p>
            <Camp eticheta={t.cont.cod} inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={cod} onChange={(e) => setCod(e.target.value)} />
            {mesajEroare}
            <Buton type="submit" marime="mic" incarca={inLucru}>
              {t.cont.confirma}
            </Buton>
          </form>
        </div>
      ) : (
        <form noValidate onSubmit={incepe} className="max-w-sm space-y-4">
          {esteTest && <p className="rounded-camp bg-fundal-avertizare px-4 py-3">{t.cont.contTest}</p>}
          <Camp eticheta={t.cont.parolaActuala} type="password" autoComplete="current-password" value={parola} onChange={(e) => setParola(e.target.value)} />
          {mesajEroare}
          <Buton type="submit" marime="mic" incarca={inLucru}>
            {t.cont.incepe}
          </Buton>
        </form>
      )}
    </Caseta>
  );
}

export function ContPropriu({ are2fa, esteTest }: { are2fa: boolean; esteTest: boolean }) {
  return (
    <div className="space-y-5">
      {!are2fa && !esteTest && <p className="rounded-camp bg-fundal-avertizare px-4 py-3">{t.cont.obligatoriu}</p>}
      <CodAplicatie are2fa={are2fa} esteTest={esteTest} />
      <Parola />
    </div>
  );
}
