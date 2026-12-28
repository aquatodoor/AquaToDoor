"use client";
/** O acțiune care nu se poate întoarce cere a doua apăsare, fără ferestre. */
import { useState } from "react";
import { Buton } from "@/componente/ui/Buton";
import { panou as t } from "@/dictionare/panou";

export function Confirmare({
  text,
  confirma,
  incarca,
  laConfirmare,
}: {
  text: string;
  confirma: string;
  incarca?: boolean;
  laConfirmare: () => void;
}) {
  const [intrebat, setIntrebat] = useState(false);
  if (!intrebat) {
    return (
      <Buton varianta="discret" marime="mic" onClick={() => setIntrebat(true)}>
        {text}
      </Buton>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-3">
      <Buton
        varianta="secundar"
        marime="mic"
        iconita="atentie"
        incarca={incarca}
        onClick={() => {
          setIntrebat(false);
          laConfirmare();
        }}
      >
        {confirma}
      </Buton>
      <Buton varianta="discret" marime="mic" onClick={() => setIntrebat(false)}>
        {t.comun.renunta}
      </Buton>
    </span>
  );
}
