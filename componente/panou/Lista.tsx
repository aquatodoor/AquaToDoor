"use client";
/** Lista unei secțiuni, cu căutare în ce este deja încărcat. */
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Eticheta } from "@/componente/ui/Etichete";
import { Camp } from "@/componente/ui/Camp";
import { Iconita } from "@/componente/ui/Iconita";
import { panou as t } from "@/dictionare/panou";

export type RandLista = {
  id: string;
  cale: string;
  titlu: string;
  detalii: string[];
  stare?: { text: string; ton: "succes" | "neutru" | "atentie" };
  test: boolean;
  imagine?: string | null;
};

/** „sticlă” se găsește și scriind „sticla”. */
const simplu = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Lista({ randuri }: { randuri: RandLista[] }) {
  const [cautare, setCautare] = useState("");
  const cerut = simplu(cautare.trim());
  const gasite = cerut ? randuri.filter((r) => simplu([r.titlu, ...r.detalii].join(" ")).includes(cerut)) : randuri;

  if (!randuri.length) return <p className="rounded-card border bg-suprafata p-6 text-ink-slab">{t.comun.niciunul}</p>;

  return (
    <div className="space-y-4">
      {randuri.length > 6 && (
        <div className="max-w-sm">
          <Camp eticheta={t.comun.cauta} type="search" value={cautare} onChange={(e) => setCautare(e.target.value)} />
        </div>
      )}
      {!gasite.length && <p className="text-ink-slab">{t.comun.nimicGasit}</p>}
      <ul className="divide-y overflow-hidden rounded-card border bg-suprafata empty:hidden">
        {gasite.map((r) => (
          <li key={r.id}>
            <Link href={r.cale} className="flex items-center gap-4 p-4 hover:bg-fundal">
              {r.imagine !== undefined && (
                <span className="relative block size-14 shrink-0 overflow-hidden rounded-camp bg-fundal-adanc">
                  {r.imagine && <Image src={`/media/${r.imagine}`} alt="" fill sizes="3.5rem" className="object-cover" />}
                </span>
              )}
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block font-bold wrap-break-word">{r.titlu}</span>
                <span className="block text-sm text-ink-slab">{r.detalii.filter(Boolean).join(" · ")}</span>
                <span className="flex flex-wrap gap-2 empty:hidden">
                  {r.stare && <Eticheta ton={r.stare.ton}>{r.stare.text}</Eticheta>}
                  {r.test && <Eticheta ton="atentie">{t.comun.test}</Eticheta>}
                </span>
              </span>
              <Iconita nume="chevron-dreapta" className="size-4 text-ink-slab" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
