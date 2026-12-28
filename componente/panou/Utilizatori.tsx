"use client";
/** Conturile panoului: adăugare, rol, parolă, codul din aplicație. */
import { useState, useTransition } from "react";
import { adaugaCont, modificaCont, reseteazaCodul, schimbaParolaContului, stergeCont, type Raspuns } from "@/app/(panou)/actiuni";
import { Confirmare } from "@/componente/panou/Confirmare";
import { Caseta } from "@/componente/panou/Pagina";
import { Buton } from "@/componente/ui/Buton";
import { Bifa, Camp, CampLista } from "@/componente/ui/Camp";
import { Eticheta } from "@/componente/ui/Etichete";
import { useToast } from "@/componente/ui/Toast";
import { panou as t } from "@/dictionare/panou";
import type { ContPanou } from "@/lib/date/utilizatori";
import { roluri } from "@/lib/roluri";

function useLucru() {
  const arata = useToast();
  const [erori, setErori] = useState<Record<string, string>>({});
  const [inLucru, porneste] = useTransition();
  function ruleaza(lucru: () => Promise<Raspuns>, mesaj: string, gata?: () => void) {
    porneste(async () => {
      const raspuns = await lucru();
      if (!raspuns.ok) {
        setErori(raspuns.erori ?? {});
        arata({ ton: "eroare", titlu: Object.values(raspuns.erori ?? {})[0] ?? raspuns.mesaj });
        return;
      }
      setErori({});
      arata({ ton: "succes", titlu: mesaj });
      gata?.();
    });
  }
  return { erori, inLucru, ruleaza };
}

function Roluri({ valoare, schimba, dezactivat }: { valoare: string; schimba: (v: string) => void; dezactivat?: boolean }) {
  return (
    <CampLista
      eticheta={t.utilizatori.rol}
      value={valoare}
      disabled={dezactivat}
      ajutor={t.explicatiiRoluri[valoare as keyof typeof t.explicatiiRoluri]}
      onChange={(e) => schimba(e.target.value)}
    >
      {roluri.map((r) => (
        <option key={r} value={r}>
          {t.roluri[r]}
        </option>
      ))}
    </CampLista>
  );
}

function Cont({ cont, propriu }: { cont: ContPanou; propriu: boolean }) {
  const { erori, inLucru, ruleaza } = useLucru();
  const [nume, setNume] = useState(cont.nume);
  const [rol, setRol] = useState<string>(cont.rol);
  const [activ, setActiv] = useState(cont.activ);
  const [parola, setParola] = useState("");

  return (
    <details className="rounded-card border bg-suprafata">
      <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-3 p-4">
        <span className="min-w-0 flex-1">
          <span className="block font-bold wrap-break-word">{cont.nume}</span>
          <span className="block text-sm wrap-break-word text-ink-slab">
            {cont.email} · {t.roluri[cont.rol]}
          </span>
        </span>
        <span className="flex flex-wrap gap-2">
          {!cont.activ && <Eticheta>{t.utilizatori.inactiv}</Eticheta>}
          {cont.esteTest && <Eticheta ton="atentie">{t.comun.test}</Eticheta>}
          <Eticheta ton={cont.are2fa ? "succes" : "neutru"}>
            {`${t.utilizatori.cod2fa}: ${cont.are2fa ? t.utilizatori.activat2fa : t.utilizatori.neactivat2fa}`}
          </Eticheta>
        </span>
      </summary>
      <div className="space-y-5 border-t p-4">
        {propriu && <p className="text-sm text-ink-slab">{t.utilizatori.pePropriaPersoana}</p>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Camp eticheta={t.utilizatori.nume} value={nume} eroare={erori.nume} onChange={(e) => setNume(e.target.value)} />
          <Roluri valoare={rol} schimba={setRol} dezactivat={propriu} />
        </div>
        <Bifa eticheta={t.utilizatori.activ} checked={activ} disabled={propriu} onChange={(e) => setActiv(e.target.checked)} />
        <Buton marime="mic" incarca={inLucru} onClick={() => ruleaza(() => modificaCont(cont.id, { nume, rol, activ }), t.comun.salvat)}>
          {t.comun.salveaza}
        </Buton>
        <div className="flex flex-wrap items-end gap-3 border-t pt-4">
          <div className="w-full max-w-xs">
            <Camp
              eticheta={t.utilizatori.parolaNoua}
              type="password"
              autoComplete="new-password"
              value={parola}
              eroare={erori.parola}
              onChange={(e) => setParola(e.target.value)}
            />
          </div>
          <Buton
            varianta="secundar"
            marime="mic"
            incarca={inLucru}
            onClick={() => ruleaza(() => schimbaParolaContului(cont.id, parola), t.cont.parolaSchimbata, () => setParola(""))}
          >
            {t.utilizatori.reseteazaParola}
          </Buton>
        </div>
        {!propriu && (
          <div className="flex flex-wrap items-center gap-4 border-t pt-4">
            {cont.are2fa && (
              <Confirmare
                text={t.utilizatori.reseteaza2fa}
                confirma={t.utilizatori.reseteaza2fa}
                incarca={inLucru}
                laConfirmare={() => ruleaza(() => reseteazaCodul(cont.id), t.comun.salvat)}
              />
            )}
            <Confirmare
              text={t.comun.sterge}
              confirma={t.comun.confirmaStergerea}
              incarca={inLucru}
              laConfirmare={() => ruleaza(() => stergeCont(cont.id), t.comun.sters)}
            />
          </div>
        )}
      </div>
    </details>
  );
}

const gol = { nume: "", email: "", rol: "OPERATOR", parola: "" };

export function Utilizatori({ conturi, idPropriu }: { conturi: ContPanou[]; idPropriu: string }) {
  const { erori, inLucru, ruleaza } = useLucru();
  const [nou, setNou] = useState(gol);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {conturi.map((c) => (
          // cheia include datele: după salvare, câmpurile pornesc din nou de la ele
          <Cont key={`${c.id}:${c.nume}:${c.rol}:${c.activ}`} cont={c} propriu={c.id === idPropriu} />
        ))}
      </div>
      <Caseta titlu={t.utilizatori.nou}>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            ruleaza(() => adaugaCont(nou), t.comun.creat, () => setNou(gol));
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Camp eticheta={t.utilizatori.nume} required value={nou.nume} eroare={erori.nume} onChange={(e) => setNou({ ...nou, nume: e.target.value })} />
            <Camp
              eticheta={t.utilizatori.email}
              type="email"
              required
              autoComplete="off"
              value={nou.email}
              eroare={erori.email}
              onChange={(e) => setNou({ ...nou, email: e.target.value })}
            />
            <Roluri valoare={nou.rol} schimba={(rol) => setNou({ ...nou, rol })} />
            <Camp
              eticheta={t.utilizatori.parola}
              type="password"
              required
              autoComplete="new-password"
              ajutor={t.utilizatori.parolaAjutor}
              value={nou.parola}
              eroare={erori.parola}
              onChange={(e) => setNou({ ...nou, parola: e.target.value })}
            />
          </div>
          <Buton type="submit" incarca={inLucru}>
            {t.comun.adauga}
          </Buton>
        </form>
      </Caseta>
    </div>
  );
}
