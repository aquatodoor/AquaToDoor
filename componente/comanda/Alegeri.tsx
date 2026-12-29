/** Ziua, ora și plata: butoane radio arătate ca piese de ales. */
import { useLimba } from "@/componente/magazin/Legatura";
import { cx } from "@/lib/cx";
import { FUS } from "@/lib/timp";

const piesa =
  "relative flex min-w-0 cursor-pointer rounded-card border-2 border-linie bg-suprafata transition-colors hover:border-linie-camp hover:bg-spuma " +
  "has-checked:border-primary has-checked:bg-apa-lumina has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary";

function Radio({ nume, valoare, ales, laAlegere }: { nume: string; valoare: string; ales: boolean; laAlegere: (v: string) => void }) {
  return (
    <input
      type="radio"
      name={nume}
      value={valoare}
      checked={ales}
      onChange={() => laAlegere(valoare)}
      className="absolute inset-0 cursor-pointer appearance-none rounded-card opacity-0"
    />
  );
}

function formate(limba: string) {
  const parte = (optiuni: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(`${limba}-MD`, { timeZone: FUS, ...optiuni });
  return {
    zi: parte({ weekday: "short" }),
    luna: parte({ month: "short" }),
    numar: parte({ day: "numeric" }),
    intreaga: parte({ weekday: "long", day: "numeric", month: "long" }),
  };
}
const dupaLimba = { ro: formate("ro"), ru: formate("ru") };

/** O zi ca o filă de calendar; cititorul de ecran aude data întreagă. */
export function ZiCalendar({ data, ales, laAlegere }: { data: string; ales: boolean; laAlegere: (v: string) => void }) {
  const moment = new Date(`${data}T12:00:00Z`);
  const { zi, luna, numar, intreaga } = dupaLimba[useLimba() === "ru" ? "ru" : "ro"];
  return (
    <label className={cx(piesa, "min-h-20 flex-col items-center justify-center px-1 py-2 text-center")}>
      <Radio nume="data" valoare={data} ales={ales} laAlegere={laAlegere} />
      <span className="sr-only">{intreaga.format(moment)}</span>
      <span aria-hidden className="text-xs font-bold text-ink-slab">
        {zi.format(moment)}
      </span>
      <span aria-hidden className="font-titlu text-3xl leading-none tabular-nums">
        {numar.format(moment)}
      </span>
      <span aria-hidden className="text-xs">
        {luna.format(moment)}
      </span>
    </label>
  );
}

export function OraLivrare({ interval, ales, laAlegere }: { interval: string; ales: boolean; laAlegere: (v: string) => void }) {
  return (
    <label className={cx(piesa, "min-h-12 items-center justify-center px-4 font-bold whitespace-nowrap tabular-nums")}>
      <Radio nume="interval" valoare={interval} ales={ales} laAlegere={laAlegere} />
      {interval}
    </label>
  );
}

export function MetodaPlataAlegere({
  valoare,
  nume,
  text,
  ales,
  laAlegere,
}: {
  valoare: string;
  nume: string;
  text: string;
  ales: boolean;
  laAlegere: (v: string) => void;
}) {
  return (
    <label className={cx(piesa, "items-start gap-3 p-4")}>
      <Radio nume="plata" valoare={valoare} ales={ales} laAlegere={laAlegere} />
      {/* cercul arată alegerea și fără culoare */}
      <span aria-hidden className={cx("mt-1 size-5 shrink-0 rounded-full border-2", ales ? "border-[0.375rem] border-primary bg-suprafata" : "border-linie-camp")} />
      <span>
        <span className="block font-bold">{nume}</span>
        <span className="block text-sm">{text}</span>
      </span>
    </label>
  );
}
