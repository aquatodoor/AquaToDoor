/** Butoane radio arătate ca segmente; tastatura și cititoarele le văd ca radio. */
export function Alegere<V extends string | number>({
  nume,
  legenda,
  optiuni,
  valoare,
  laAlegere,
}: {
  nume: string;
  legenda: string;
  optiuni: { valoare: V; text: string }[];
  valoare: V;
  laAlegere: (v: V) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-bold">{legenda}</legend>
      <div className="flex flex-wrap gap-2">
        {optiuni.map((o) => (
          <label
            key={o.valoare}
            className="inline-flex min-h-11 min-w-16 cursor-pointer items-center justify-center rounded-control border border-linie-camp bg-suprafata px-4 text-center text-sm font-bold hover:bg-spuma has-checked:border-ink has-checked:bg-ink has-checked:text-suprafata has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input type="radio" name={nume} className="sr-only" checked={o.valoare === valoare} onChange={() => laAlegere(o.valoare)} />
            {o.text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
