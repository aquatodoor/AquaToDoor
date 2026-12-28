/** Culorile din /design-system: tema, nuanțele și perechile verificate. */
import { nuante, type CuloareBaza } from "@/config/nuante";
import { perechiCulori, praguri } from "@/config/perechi";
import { theme } from "@/config/theme";
import type { Dictionar } from "@/dictionare/ro";
import { contrast, hex, variabila } from "@/lib/culoare";

const culoare = (nume: Parameters<typeof variabila>[0]) => `var(${variabila(nume)})`;
const zecimale = (numar: number) => numar.toFixed(2).replace(".", ",");

export function Paleta({ dict }: { dict: Dictionar }) {
  const text = dict.culori;

  return (
    <div className="space-y-10">
      <p className="max-w-prose text-ink-slab">{text.introducere}</p>

      <div className="space-y-4">
        <h3 className="text-xl">{text.baza}</h3>
        <ul className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {(Object.keys(theme) as CuloareBaza[]).map((nume) => (
            <li
              key={nume}
              className="flex overflow-hidden rounded-card border bg-suprafata sm:flex-col"
            >
              <div className="w-24 shrink-0 sm:h-20 sm:w-full" style={{ background: culoare(nume) }} />
              <div className="min-w-0 p-3">
                <p className="font-bold">{nume}</p>
                <p className="text-sm tabular-nums uppercase">{hex(nume)}</p>
                <p className="mt-1 text-sm text-ink-slab">{text.roluri[nume]}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl">{text.derivate}</h3>
        <ul className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5">
          {nuante.map(({ nume }) => (
            <li key={nume} className="min-w-0">
              <div
                className="h-14 rounded-xl border"
                style={{ background: culoare(nume) }}
                data-nuanta={nume}
              />
              <p className="mt-1 text-xs break-words">{nume}</p>
              <p className="text-xs text-ink-slab tabular-nums uppercase">{hex(nume)}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl">{text.perechi}</h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {perechiCulori.map((pereche) => (
            <li
              key={`${pereche.rol}-${pereche.text}-${pereche.fundal}`}
              className="min-w-0 rounded-xl border p-3"
              style={{
                background: culoare(pereche.fundal),
                color: pereche.rol === "grafic" ? undefined : culoare(pereche.text),
              }}
            >
              {/* pe un element grafic, textul tile-ului rămâne într-o culoare lizibilă */}
              <Eticheta pereche={pereche} dict={dict} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Eticheta({ pereche, dict }: { pereche: (typeof perechiCulori)[number]; dict: Dictionar }) {
  const { text, fundal, rol } = pereche;
  const detalii = (
    <p className="mt-1 text-xs break-words">
      {text} / {fundal}
      <br />
      {zecimale(contrast(text, fundal))}:1, {dict.culori.minim} {zecimale(praguri[rol])}
    </p>
  );

  if (rol === "grafic") {
    // textul stă pe o plăcuță proprie, ca să nu depindă de culoarea testată
    return (
      <>
        <span
          aria-hidden="true"
          className="block h-7 w-16 rounded-md border-3"
          style={{ borderColor: culoare(text) }}
        />
        <div className="mt-2 rounded-md bg-suprafata px-2 py-1 text-ink">
          <p className="text-sm font-semibold">{dict.culori.tipuri.grafic}</p>
          {detalii}
        </div>
      </>
    );
  }

  return (
    <>
      <p className={rol === "mare" ? "text-2xl font-bold" : "font-semibold"}>{dict.culori.exemplu}</p>
      {/* raportul se citește în ink pe plăcuță: verdele de bază nu e permis la text mic */}
      {rol === "mare" ? (
        <div className="rounded-md bg-suprafata px-2 pb-1 text-ink">{detalii}</div>
      ) : (
        detalii
      )}
    </>
  );
}
