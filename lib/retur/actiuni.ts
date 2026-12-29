"use server";
/**
 * Cererea de retur. Adresă publică: nimic din ce primește nu e de încredere.
 * Apare în panou, la „Cereri de retur”. Răspunsul nu spune dacă numărul și
 * telefonul se potrivesc cu o comandă.
 */
import { headers } from "next/headers";
import { after } from "next/server";
import { noteazaEsec as noteaza, preaMulte } from "@/lib/auth/limita";
import { noteazaCerereRetur } from "@/lib/date/cereri";
import { emailConfigurat } from "@/lib/email/configurat";
import { adresaClient } from "@/lib/http/adresa";
import { notificaRetur } from "@/lib/notificari";
import { campuriRetur, valideazaRetur, type CampRetur } from "./formular";

export type StareRetur =
  | { ok: true; numar: number; email: string; confirmare: boolean }
  | {
      ok: false;
      erori: Partial<Record<CampRetur, CampRetur>>;
      general?: "preaMulte" | "general";
      /** Ce a scris omul, ca formularul să nu se golească. */
      valori: Record<CampRetur, string>;
    }
  | null;

export async function cereRetur(_inainte: StareRetur, formular: FormData): Promise<StareRetur> {
  const valori = Object.fromEntries(
    campuriRetur.map((camp) => {
      const valoare = formular.get(camp);
      return [camp, typeof valoare === "string" ? valoare.slice(0, 5000) : ""];
    }),
  ) as Record<CampRetur, string>;
  // numai dacă emailul chiar poate pleca (sau se scrie local, în afara producției)
  const confirmare = process.env.MEDIU !== "productie" || emailConfigurat();

  // câmp ascuns pe care numai un robot îl completează: primește același răspuns, fără urme
  if (formular.get("site_web")) return { ok: true, numar: Number(valori.comanda) || 0, email: valori.email.slice(0, 200), confirmare };

  const verificat = valideazaRetur(valori);
  if (verificat.erori) return { ok: false, erori: verificat.erori, valori };
  const { date } = verificat;

  const chei = [
    [`retur-ip:${adresaClient(await headers())}`, 8],
    // confirmarea pleacă la adresa scrisă: puține pe adresă
    [`retur-email:${date.email.toLowerCase()}`, 3],
    ["retur-toate", 60],
  ] as const;
  if (chei.some(([cheie, maxim]) => preaMulte(cheie, maxim))) return { ok: false, erori: {}, general: "preaMulte", valori };
  // se numără înainte de lucru: cereri simultane nu trec toate
  chei.forEach(([cheie]) => noteaza(cheie));

  try {
    const cerere = await noteazaCerereRetur(date);
    // după răspuns: o problemă la email nu atinge cererea deja scrisă
    if (cerere) after(() => notificaRetur({ ...cerere, tip: date.tip, email: date.email }));
  } catch (eroare) {
    // fără obiectul întreg: conține datele celui care scrie
    console.error("Cererea de retur nu a reușit:", (eroare as { code?: string }).code ?? (eroare as Error).name);
    return { ok: false, erori: {}, general: "general", valori };
  }
  return { ok: true, numar: date.comandaNumar, email: date.email, confirmare };
}
