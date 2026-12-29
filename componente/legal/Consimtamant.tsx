"use client";

/**
 * Întrebarea despre cookie-uri, alegerea pe categorii de pe /politica-cookies și
 * butonul din subsol. „Accept” și „Refuz” sunt același buton, cu alt text.
 */
import Link from "@/componente/magazin/Legatura";
import { useState } from "react";
import { Buton } from "@/componente/ui/Buton";
import { Bifa } from "@/componente/ui/Camp";
import type { Dictionar } from "@/dictionare/ro";
import { alege, redeschide, useStareAcord, type Acord } from "@/lib/consimtamant";

type Texte = Dictionar["consimtamant"];

const TOT: Acord = { analiza: true, marketing: true };
const NIMIC: Acord = { analiza: false, marketing: false };

export function BannerConsimtamant({ texte, catre }: { texte: Texte; catre: string }) {
  const stare = useStareAcord();
  if (!stare || (stare.alegere && !stare.redeschis)) return null;

  return (
    <section
      data-consimtamant
      aria-labelledby="consimtamant-titlu"
      // sub lg e o bandă joasă, ca butoanele de cumpărare de deasupra ei să rămână la vedere
      className="fixed inset-x-0 bottom-[calc(var(--peste-bare,3.5rem)+env(safe-area-inset-bottom))] z-40 border-t-4 border-adanc bg-suprafata shadow-medie lg:right-auto lg:bottom-4 lg:left-4 lg:max-w-md lg:rounded-panou lg:border-x lg:border-b"
    >
      <div className="space-y-2 px-4 py-2 sm:flex sm:items-center sm:gap-6 sm:space-y-0 sm:py-3 lg:block lg:space-y-3 lg:p-5">
        <h2 id="consimtamant-titlu" className="sr-only lg:not-sr-only lg:text-2xl">
          {texte.titlu}
        </h2>
        <p className="text-sm sm:flex-1">
          {texte.text}{" "}
          <Link href={`${catre}#alegeri`} className="font-bold text-primary underline underline-offset-2">
            {texte.detalii}
          </Link>
        </p>
        <div className="grid grid-cols-2 gap-3 sm:shrink-0">
          <Buton varianta="secundar" onClick={() => alege(NIMIC)}>
            {texte.refuz}
          </Buton>
          <Buton varianta="secundar" onClick={() => alege(TOT)}>
            {texte.accept}
          </Buton>
        </div>
      </div>
    </section>
  );
}

function Formular({ texte, initial }: { texte: Texte; initial: Acord }) {
  const [acord, setAcord] = useState(initial);
  const [salvat, setSalvat] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        alege(acord);
        setSalvat(true);
      }}
    >
      <Bifa eticheta={texte.necesare} checked disabled readOnly />
      {(["analiza", "marketing"] as const).map((c) => (
        <Bifa
          key={c}
          eticheta={texte.categorii[c]}
          checked={acord[c]}
          onChange={(e) => {
            setAcord({ ...acord, [c]: e.target.checked });
            setSalvat(false);
          }}
        />
      ))}
      <div className="flex flex-wrap items-center gap-4">
        <Buton type="submit">{texte.salveaza}</Buton>
        <p role="status" className="text-sm font-bold">
          {salvat ? texte.salvat : ""}
        </p>
      </div>
    </form>
  );
}

export function AlegeriConsimtamant({ texte }: { texte: Texte }) {
  const stare = useStareAcord();
  if (!stare) return <p>{texte.faraScript}</p>;
  const acord = stare.alegere ?? NIMIC;
  // cheia: o alegere făcută în bandă reîncarcă bifele
  return <Formular key={stare.alegere?.la ?? 0} texte={texte} initial={{ analiza: acord.analiza, marketing: acord.marketing }} />;
}

export function ButonAlegere({ text, className }: { text: string; className: string }) {
  return (
    <button type="button" className={className} onClick={redeschide}>
      {text}
    </button>
  );
}
