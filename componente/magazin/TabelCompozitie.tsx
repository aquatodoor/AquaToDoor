/**
 * Compoziția minerală, ca pe un buletin de analiză. Deasupra, „straturile”:
 * ponderea fiecărui ion în suma celor din tabel. Valorile vin numai dintr-un
 * buletin real; fără el se afișează starea goală.
 */
import { StareGoala } from "@/componente/ui/Stari";

const ioni = [
  { cheie: "bicarbonati", simbol: "HCO₃⁻", culoare: "bg-adanc" },
  { cheie: "calciu", simbol: "Ca²⁺", culoare: "bg-primary" },
  { cheie: "sulfati", simbol: "SO₄²⁻", culoare: "bg-secondary" },
  { cheie: "magneziu", simbol: "Mg²⁺", culoare: "bg-nature" },
  { cheie: "cloruri", simbol: "Cl⁻", culoare: "bg-piatra-umbra" },
  { cheie: "sodiu", simbol: "Na⁺", culoare: "bg-apa-lumina" },
  { cheie: "potasiu", simbol: "K⁺", culoare: "bg-piatra" },
  { cheie: "nitrati", simbol: "NO₃⁻", culoare: "bg-apa" },
] as const;

type Ion = (typeof ioni)[number]["cheie"];

export type Compozitie = Partial<Record<Ion | "mineralizare" | "ph", number>> & {
  buletinNr?: string;
  /** Deja formatată. */
  buletinData?: string;
};

export type TexteCompozitie = {
  titlu: string;
  element: string;
  valoare: string;
  unitate: string;
  mineralizare: string;
  ph: string;
  straturi: string;
  /** Conține `{numar}` și `{data}`. */
  buletin: string;
  gol: { titlu: string; text: string };
  ioni: Record<Ion, string>;
};

const numar = (n: number) => String(n).replace(".", ",");

export function TabelCompozitie({ compozitie, texte }: { compozitie?: Compozitie; texte: TexteCompozitie }) {
  const prezenti = ioni
    .map((ion) => ({ ...ion, mg: compozitie?.[ion.cheie] }))
    .filter((ion): ion is (typeof ioni)[number] & { mg: number } => ion.mg !== undefined);

  if (!compozitie || prezenti.length === 0) {
    return (
      <div className="rounded-card border bg-suprafata">
        <StareGoala titlu={texte.gol.titlu} text={texte.gol.text} />
      </div>
    );
  }

  const total = prezenti.reduce((suma, ion) => suma + ion.mg, 0);
  const { mineralizare, ph, buletinNr, buletinData } = compozitie;

  return (
    <div className="space-y-6 rounded-card border bg-suprafata p-5 sm:p-8">
      {(mineralizare !== undefined || ph !== undefined) && (
        <dl className="flex flex-wrap gap-x-12 gap-y-4">
          {mineralizare !== undefined && (
            <div>
              <dt className="text-sm text-ink-slab">{texte.mineralizare}</dt>
              <dd className="font-titlu text-4xl tabular-nums">
                {numar(mineralizare)} <span className="text-lg">{texte.unitate}</span>
              </dd>
            </div>
          )}
          {ph !== undefined && (
            <div>
              <dt className="text-sm text-ink-slab">{texte.ph}</dt>
              <dd className="font-titlu text-4xl tabular-nums">{numar(ph)}</dd>
            </div>
          )}
        </dl>
      )}

      <div aria-hidden="true" className="space-y-2">
        <p className="text-sm text-ink-slab">{texte.straturi}</p>
        <div className="flex h-10 gap-px overflow-hidden rounded-camp">
          {prezenti.map((ion) => (
            <span key={ion.cheie} className={ion.culoare} style={{ flexGrow: ion.mg / total }} />
          ))}
        </div>
      </div>

      <table className="w-full border-collapse text-left">
        <caption className="sr-only">{texte.titlu}</caption>
        <thead>
          <tr className="border-b-2 border-ink text-sm">
            <th scope="col" className="py-2 font-bold">
              {texte.element}
            </th>
            <th scope="col" className="py-2 text-right font-bold">
              {texte.valoare}, {texte.unitate}
            </th>
          </tr>
        </thead>
        <tbody>
          {prezenti.map((ion) => (
            <tr key={ion.cheie} className="border-b transition-colors hover:bg-fundal">
              <th scope="row" className="py-3 font-normal">
                <span className="flex items-center gap-3">
                  <span aria-hidden="true" className={`size-3 shrink-0 rounded-sm ${ion.culoare}`} />
                  <span>
                    {texte.ioni[ion.cheie]} <span className="text-sm text-ink-slab">{ion.simbol}</span>
                  </span>
                </span>
              </th>
              <td className="py-3 text-right font-titlu text-lg tabular-nums">{numar(ion.mg)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {buletinNr && buletinData && (
        <p className="text-sm text-ink-slab">{texte.buletin.replace("{numar}", () => buletinNr).replace("{data}", () => buletinData)}</p>
      )}
    </div>
  );
}
