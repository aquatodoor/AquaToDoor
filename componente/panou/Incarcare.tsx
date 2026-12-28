"use client";
/** Încărcarea fișierelor prin /api/panou/incarca și afișarea imaginilor. */
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { Camp } from "@/componente/ui/Camp";
import { Unelte } from "@/componente/panou/Unelte";
import { Eticheta } from "@/componente/ui/Etichete";
import { panou as t } from "@/dictionare/panou";
import type { Imagine } from "@/lib/panou/tipuri";
import { cx } from "@/lib/cx";

type Rezultat = { cheie: string; latime: number; inaltime: number };

export function IncarcaFisier({
  dosar,
  text,
  dezactivat,
  multiplu,
  laIncarcare,
}: {
  dosar: string;
  text: string;
  dezactivat?: boolean;
  multiplu?: boolean;
  laIncarcare: (fisiere: Rezultat[]) => void;
}) {
  const id = useId();
  const [stare, setStare] = useState<"liber" | "trimite" | "esec">("liber");
  const document = dosar === "documente";
  // încărcarea durează: rezultatul se adaugă la valorile de atunci, nu la cele de la început
  const gataIncarcat = useRef(laIncarcare);
  useEffect(() => {
    gataIncarcat.current = laIncarcare;
  });

  async function trimite(fisiere: File[]) {
    setStare("trimite");
    const gata: Rezultat[] = [];
    let esuat = false;
    for (const fisier of fisiere) {
      const formular = new FormData();
      formular.set("fisier", fisier);
      formular.set("dosar", dosar);
      const raspuns = await fetch("/api/panou/incarca", { method: "POST", body: formular }).catch(() => null);
      if (raspuns?.ok) gata.push(await raspuns.json());
      else esuat = true;
    }
    setStare(esuat ? "esec" : "liber");
    if (gata.length) gataIncarcat.current(gata);
  }

  return (
    // formularul nu se salvează cât un fișier este pe drum
    <div className="space-y-2" data-incarca={stare === "trimite" || undefined}>
      <input
        id={id}
        type="file"
        className="peer sr-only"
        accept={document ? "application/pdf" : "image/jpeg,image/png,image/webp,image/avif"}
        multiple={multiplu}
        disabled={dezactivat || stare === "trimite"}
        onChange={(e) => {
          const fisiere = [...(e.target.files ?? [])];
          // același fișier poate fi ales din nou după o greșeală
          e.target.value = "";
          if (fisiere.length) void trimite(fisiere);
        }}
      />
      <label
        htmlFor={id}
        className={cx(
          "inline-flex min-h-11 items-center gap-2 rounded-control border border-ink px-4 text-sm font-bold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary",
          dezactivat ? "cursor-not-allowed border-linie! text-ink-dezactivat" : "cursor-pointer hover:bg-spuma",
        )}
      >
        {stare === "trimite" ? t.campuri.seIncarca : text}
      </label>
      {stare === "esec" && (
        <p role="alert" className="text-sm font-bold text-eroare">
          {t.campuri.incarcareEsuata}
        </p>
      )}
    </div>
  );
}

/** O imagine încărcată, cu textul alternativ lângă ea. */
export function ImagineIncarcata({
  imagine,
  eroare,
  dezactivat,
  schimba,
  unelte,
}: {
  imagine: Imagine;
  eroare?: string;
  dezactivat?: boolean;
  schimba: (imagine: Imagine) => void;
  unelte: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 rounded-camp border p-3 sm:flex-row">
      <span className="relative block size-28 shrink-0 overflow-hidden rounded-camp bg-fundal-adanc">
        <Image src={`/media/${imagine.cheie}`} alt={imagine.alt} fill sizes="7rem" className="object-contain" />
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <Camp
          eticheta={t.campuri.altImagine}
          value={imagine.alt}
          eroare={eroare}
          disabled={dezactivat}
          maxLength={300}
          onChange={(e) => schimba({ ...imagine, alt: e.target.value })}
        />
        {imagine.provizorie && <Eticheta ton="atentie">{t.campuri.provizorie}</Eticheta>}
        <Unelte>{unelte}</Unelte>
      </div>
    </div>
  );
}
