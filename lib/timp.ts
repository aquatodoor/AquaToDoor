/**
 * Timpul: în baza de date UTC, pe ecran ora Chișinăului (docs/arhitectura.md,
 * secțiunea 4.2). Fără biblioteci, numai Intl.
 */
export const FUS = "Europe/Chisinau";

const parti = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUS,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function local(data: Date) {
  const p = Object.fromEntries(parti.formatToParts(data).map(({ type, value }) => [type, value]));
  return { an: +p.year, luna: +p.month, zi: +p.day, ora: +p.hour, minut: +p.minute };
}

/** Cu cât e ora locală înaintea UTC la momentul dat, în milisecunde. */
function decalaj(moment: number): number {
  const l = local(new Date(moment));
  return Date.UTC(l.an, l.luna - 1, l.zi, l.ora, l.minut) - Math.floor(moment / 60_000) * 60_000;
}

/**
 * `2026-01-05` sau `2026-01-05T10:00`, citite ca oră a Chișinăului.
 * Întoarce `null` pentru o dată care nu există.
 */
export function dinLocal(text: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(text);
  if (!m) return null;
  const [an, luna, zi, ora, minut] = [+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0)];
  const naiv = Date.UTC(an, luna - 1, zi, ora, minut);
  const verificare = new Date(naiv);
  if (verificare.getUTCMonth() !== luna - 1 || verificare.getUTCDate() !== zi || ora > 23 || minut > 59) return null;
  // a doua trecere prinde schimbarea orei de vară
  return new Date(naiv - decalaj(naiv - decalaj(naiv)));
}

const doua = (n: number) => String(n).padStart(2, "0");

/** Valoarea pentru `<input type="datetime-local">`. */
export function pentruCampDataOra(data: Date): string {
  const l = local(data);
  return `${l.an}-${doua(l.luna)}-${doua(l.zi)}T${doua(l.ora)}:${doua(l.minut)}`;
}

/** Valoarea pentru `<input type="date">`. */
export const pentruCampData = (data: Date) => pentruCampDataOra(data).slice(0, 10);

const lunga = new Intl.DateTimeFormat("ro-MD", { timeZone: FUS, day: "numeric", month: "long", year: "numeric" });
const scurta = new Intl.DateTimeFormat("ro-MD", {
  timeZone: FUS,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const rusa = new Intl.DateTimeFormat("ru-MD", { timeZone: FUS, day: "numeric", month: "long", year: "numeric" });

/** „5 ianuarie 2026” sau „5 января 2026 г.” */
export const formatData = (data: Date, limba = "ro") => (limba === "ru" ? rusa : lunga).format(data);
/** „5 ian. 2026, 10:00” */
export const formatDataOra = (data: Date) => scurta.format(data);
