"use client";

/** Ce folosesc sertarul, pagina coșului și comanda: rândurile de afișat și schimbările lor. */
import Image from "next/image";
import { useState } from "react";
import type { LinieSertar } from "@/componente/cos/LiniiCos";
import { puneCantitate, stergeDinCos, useCos, useDetaliiCos } from "@/lib/cos/depozit";
import type { CosSocotit } from "@/lib/date/cos";
import { formatLei, formatLitri } from "@/lib/preturi/format";
import { urlFisier } from "@/lib/stocare/url";

export type TexteLinie = { moneda: string; peBucata: string; litru: string; deTest: string; fotografie: string };

type Imagine = CosSocotit["linii"][number]["imagine"];

export function ImagineProdus({ imagine, nume, sizes = "4rem" }: { imagine: Imagine; nume: string; sizes?: string }) {
  if (!imagine) return null;
  return <Image src={urlFisier(imagine.cheie)} width={imagine.latime} height={imagine.inaltime} alt={nume} sizes={sizes} />;
}

export const marime = (volumMl: number, unitati: number, litru: string) =>
  `${unitati > 1 ? `${unitati} × ` : ""}${formatLitri(volumMl)} ${litru}`;

/**
 * Rândurile coșului de acum, cu datele ultimului răspuns. O cantitate abia
 * aleasă se vede imediat, iar suma vine când răspunde serverul.
 */
export function useRanduriCos(texte: TexteLinie) {
  const cos = useCos();
  const detalii = useDetaliiCos();
  const [asteptat, setAsteptat] = useState<Record<string, number>>({});

  const dupaSlug = new Map(detalii.date?.linii.map((l) => [l.slug, l]));
  const randuri: LinieSertar[] = cos.linii.flatMap(({ slug, cantitate }) => {
    const l = dupaSlug.get(slug);
    if (!l) return [];
    return [
      {
        id: slug,
        nume: l.nume,
        href: `/produs/${slug}`,
        detalii: [
          marime(l.volumMl, l.unitati, texte.litru),
          `${formatLei(l.pretUnitar)} ${texte.moneda} ${texte.peBucata}`,
          l.oferta,
          l.esteTest ? texte.deTest : null,
        ]
          .filter(Boolean)
          .join(" · "),
        imagine: <ImagineProdus imagine={l.imagine} nume={texte.fotografie.replace("{nume}", () => l.nume)} />,
        total: l.total,
        cantitate: asteptat[slug] ?? cantitate,
      },
    ];
  });

  async function schimba(slug: string, cantitate: number) {
    setAsteptat((a) => ({ ...a, [slug]: cantitate }));
    // eroarea se vede din starea coșului
    await puneCantitate(slug, cantitate).catch(() => {});
    setAsteptat((a) => {
      if (a[slug] !== cantitate) return a;
      const rest = { ...a };
      delete rest[slug];
      return rest;
    });
  }

  const sterge = (slug: string) => void stergeDinCos(slug).catch(() => {});

  return { cos, detalii, randuri, schimba, sterge };
}
