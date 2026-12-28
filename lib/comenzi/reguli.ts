/**
 * Ce date ale unei comenzi sunt acceptate. Aceleași reguli pentru comanda din
 * panou și pentru coșul de pe site: le aplică funcția care scrie comanda.
 */
import { pentruCampData, pentruCampDataOra } from "../timp.ts";

export const emailValid = (email: string) => email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

/** Cât de departe în viitor se poate programa o livrare. */
export const ZILE_IN_AVANS = 60;

/** Ultima zi care se poate alege, ca `2026-03-06`. */
export const ultimaZiDeLivrare = (acum = new Date()) =>
  pentruCampData(new Date(acum.getTime() + ZILE_IN_AVANS * 86_400_000));

type ZonaLivrare = { intervale: { zile: number[]; deLa: string; panaLa: string }[] };

export const etichetaInterval = (i: { deLa: string; panaLa: string }) => `${i.deLa}–${i.panaLa}`;

export type ProblemaLivrare =
  | { camp: "data"; cod: "dataTrecuta" }
  | { camp: "data"; cod: "dataPreaDeparte"; detalii: string }
  /** `detalii`: zilele în care zona livrează, 1 = luni, despărțite prin virgulă. */
  | { camp: "data"; cod: "ziNelivrata"; detalii: string }
  | { camp: "interval"; cod: "interval" | "intervalTrecut" };

/** Ziua și intervalul trebuie să fie în viitor și în programul zonei. Ora e a Chișinăului. */
export function verificaLivrarea(data: Date, interval: string, zona: ZonaLivrare, acum = new Date()): ProblemaLivrare | null {
  const zi = pentruCampData(data);
  const azi = pentruCampData(acum);
  if (zi < azi) return { camp: "data", cod: "dataTrecuta" };
  if (zi > ultimaZiDeLivrare(acum)) return { camp: "data", cod: "dataPreaDeparte", detalii: String(ZILE_IN_AVANS) };

  const [an, luna, numar] = zi.split("-").map(Number);
  const ziua = new Date(Date.UTC(an, luna - 1, numar)).getUTCDay() || 7;
  const livrate = [...new Set(zona.intervale.flatMap((i) => i.zile))].sort();
  if (!livrate.includes(ziua)) return { camp: "data", cod: "ziNelivrata", detalii: livrate.join(",") };

  const alese = zona.intervale.filter((i) => etichetaInterval(i) === interval && i.zile.includes(ziua));
  if (!alese.length) return { camp: "interval", cod: "interval" };
  // un interval de azi care s-a încheiat este și el în trecut
  const ora = pentruCampDataOra(acum).slice(11);
  if (zi === azi && alese.every((i) => i.panaLa <= ora)) return { camp: "interval", cod: "intervalTrecut" };
  return null;
}
