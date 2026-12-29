"use client";

/**
 * Calculatorul pentru firme. Rezultatul e desenat ca nivelul apei din stoc pe
 * patru săptămâni: urcă la fiecare comandă și scade în zilele de lucru.
 */
import { useState } from "react";
import { Alegere } from "@/componente/ui/Alegere";
import { Iconita } from "@/componente/ui/Iconita";
import { SelectorCantitate } from "@/componente/ui/SelectorCantitate";
import type { Dictionar } from "@/dictionare/ro";
import { costBucati, planAprovizionare, SAPTAMANI, type Pret } from "@/lib/companii/calcul";
import { MAXIM_MESAJ } from "@/lib/companii/formular";
import { formatLei } from "@/lib/preturi/format";

export type ProdusFirma = Pret & {
  slug: string;
  nume: string;
  /** Litrii dintr-o bucată de vânzare. */
  litri: number;
  esteTest: boolean;
};

export type TexteCalculatorFirme = Dictionar["firme"]["calculator"] & { moneda: string; deTest: string };

const zecimal = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

/** Nivelul apei: fiecare comandă ridică linia, zilele de lucru o coboară. */
function Nivel({
  comenzi,
  texte,
}: {
  comenzi: ReturnType<typeof planAprovizionare>["comenzi"];
  texte: TexteCalculatorFirme;
}) {
  const max = Math.max(...comenzi.map((c) => c.dupa), 1);
  const pas = 1000 / comenzi.length;
  const y = (litri: number) => 200 - (litri / max) * 188;
  const linie = comenzi
    .map((c, i) => `L${i * pas},${y(c.inainte)} L${i * pas},${y(c.dupa)} L${(i + 1) * pas},${y(c.ramas)}`)
    .join(" ");

  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-baseline justify-between gap-4 text-sm">
        <span className="font-bold">{texte.grafic}</span>
        <span className="whitespace-nowrap text-ink-slab">
          {zecimal(max)} {texte.litri}
        </span>
      </figcaption>
      <div role="img" aria-label={texte.graficText.replace("{max}", zecimal(max))} className="relative">
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" className="block h-40 w-full border-b border-ink sm:h-48">
          {/* săptămânile, ca repere */}
          {[1, 2, 3].map((s) => (
            <line key={s} x1={(s * 1000) / SAPTAMANI} x2={(s * 1000) / SAPTAMANI} y1="0" y2="200" className="stroke-linie" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={`M0,200 ${linie} L1000,200 Z`} className="fill-apa-lumina" />
          <path d={`M${linie.slice(1)}`} fill="none" className="stroke-adanc" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {/* punctul comenzii stă în vârful urcării */}
        {comenzi.map((c, i) => (
          <span
            key={i}
            aria-hidden
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-adanc bg-suprafata"
            style={{ left: `max(0.3rem, ${(i * 100) / comenzi.length}%)`, top: `${y(c.dupa) / 2}%` }}
          />
        ))}
      </div>
      <div aria-hidden className="grid grid-cols-4 pt-1 text-xs text-ink-slab">
        {Array.from({ length: SAPTAMANI }, (_, i) => (
          <span key={i}>{texte.saptamana.replace("{n}", String(i + 1))}</span>
        ))}
      </div>
    </figure>
  );
}

export function CalculatorFirme({ produse, texte }: { produse: ProdusFirma[]; texte: TexteCalculatorFirme }) {
  const [angajati, setAngajati] = useState(20);
  const [zile, setZile] = useState(5);
  const [peZi, setPeZi] = useState(1);
  const [saptamani, setSaptamani] = useState(1);
  const [slug, setSlug] = useState(produse[0].slug);

  const produs = produse.find((p) => p.slug === slug) ?? produse[0];
  const { comenzi } = planAprovizionare({ angajati, litriPeZi: peZi, zile, saptamani, litriBucata: produs.litri });
  const prima = comenzi[0];
  const bucati = comenzi.reduce((s, c) => s + c.bucati, 0);
  const cost = comenzi.reduce((s, c) => s + costBucati(produs, c.bucati), 0);
  const numarComenzi = comenzi.filter((c) => c.bucati > 0).length;
  const litriPrima = prima.bucati * produs.litri;

  /** Trece cifrele în formular; linkul duce acolo și fără această completare. */
  function puneInCerere() {
    const numar = document.getElementById("oferta-angajati") as HTMLInputElement | null;
    const mesaj = document.getElementById("oferta-mesaj") as HTMLTextAreaElement | null;
    if (!numar || !mesaj) return;
    numar.value = String(angajati);
    const rand = texte.rand
      .replace("{angajati}", String(angajati))
      .replace("{bucati}", String(prima.bucati))
      .replace("{produs}", () => produs.nume)
      .replace("{perioada}", saptamani === 1 ? texte.perioadeRand.una : texte.perioadeRand.doua);
    // rândul pus mai devreme se înlocuiește; ce a scris omul rămâne
    const inceput = texte.rand.split("{")[0];
    const scrise = mesaj.value.split("\n").filter((r) => r && !r.startsWith(inceput));
    mesaj.value = [...scrise, rand].join("\n").slice(0, MAXIM_MESAJ);
    // după saltul la ancoră, care altfel ia focusul
    setTimeout(() => document.getElementById("oferta-companie")?.focus({ preventScroll: true }));
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
      <div className="min-w-0 space-y-6">
        <div>
          <p className="mb-2 text-sm font-bold">{texte.angajati}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <SelectorCantitate texte={texte.angajatiCantitate} valoare={angajati} maxim={999} laSchimbare={setAngajati} />
            <input
              type="range"
              min={1}
              max={200}
              value={Math.min(angajati, 200)}
              onChange={(e) => setAngajati(Number(e.target.value))}
              aria-label={texte.angajatiCursor}
              className="h-11 min-w-40 flex-1 cursor-pointer"
            />
          </div>
        </div>
        <Alegere
          nume="firme-zile"
          legenda={texte.zile}
          valoare={zile}
          laAlegere={setZile}
          optiuni={[5, 6, 7].map((v) => ({ valoare: v, text: String(v) }))}
        />
        <Alegere
          nume="firme-consum"
          legenda={texte.consum}
          valoare={peZi}
          laAlegere={setPeZi}
          optiuni={[0.5, 1, 1.5, 2].map((v) => ({ valoare: v, text: `${zecimal(v)} ${texte.litri}` }))}
        />
        <Alegere
          nume="firme-perioada"
          legenda={texte.perioada}
          valoare={saptamani}
          laAlegere={setSaptamani}
          optiuni={[
            { valoare: 1, text: texte.perioade.una },
            { valoare: 2, text: texte.perioade.doua },
          ]}
        />
        {produse.length > 1 && (
          <Alegere nume="firme-produs" legenda={texte.produs} valoare={produs.slug} laAlegere={setSlug} optiuni={produse.map((p) => ({ valoare: p.slug, text: p.nume }))} />
        )}
        <p className="max-w-md text-sm text-ink-slab">{texte.ipoteza.replace("{litri}", zecimal(peZi))}</p>
      </div>

      <div className="flex min-w-0 flex-col gap-6 rounded-panou bg-suprafata p-5 sm:p-8">
        <div aria-live="polite" aria-atomic="true" data-rezultat>
          <p className="text-sm text-ink-slab">{texte.laComanda}</p>
          <p className="font-titlu text-3xl tabular-nums">
            {prima.bucati} × {produs.nume}
          </p>
          <p className="mt-1">{texte.cantitate.replace("{litri}", zecimal(litriPrima)).replace("{kg}", String(Math.round(litriPrima)))}</p>
          <dl className="mt-4 grid gap-x-6 gap-y-3 border-t border-ink pt-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-ink-slab">{texte.luna}</dt>
              <dd className="font-titlu text-2xl tabular-nums">
                {texte.lunaValoare
                  .replace("{bucati}", String(bucati))
                  .replace("{comenzi}", numarComenzi === 1 ? texte.comenzi.una : texte.comenzi.multe.replace("{n}", String(numarComenzi)))}
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-slab">{texte.cost}</dt>
              <dd className="font-titlu text-2xl tabular-nums">
                {formatLei(cost)} {texte.moneda}
              </dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-ink-slab">{texte.costNota}</p>
        </div>

        <Nivel comenzi={comenzi} texte={texte} />

        <div className="mt-auto space-y-2">
          <a
            href="#cerere"
            onClick={puneInCerere}
            className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-control bg-primary px-6 text-center text-lg font-bold text-suprafata hover:bg-primary-hover active:bg-adanc"
          >
            {texte.pune}
            <Iconita nume="sageata" />
          </a>
          {produs.esteTest && <p className="text-xs text-avertizare">{texte.deTest}</p>}
        </div>
      </div>
    </div>
  );
}
