"use server";
/**
 * Cererea de ofertă de pe /pentru-companii. Adresă publică: nimic din ce
 * primește nu e de încredere. Apare în panou cu starea „nouă”.
 */
import { headers } from "next/headers";
import { after } from "next/server";
import { noteazaEsec as noteaza, preaMulte } from "@/lib/auth/limita";
import { noteazaCerereOferta } from "@/lib/date/cereri";
import { adresaClient } from "@/lib/http/adresa";
import { notificaCerereOferta } from "@/lib/notificari";
import { campuriOferta, valideazaCerere, type CampOferta } from "./formular";

export type ValoriOferta = Record<CampOferta, string>;

export type StareOferta =
  | { ok: true; telefon: string }
  | {
      ok: false;
      erori: Partial<Record<CampOferta, CampOferta>>;
      general?: "preaMulte" | "general";
      /** Ce a scris omul, ca formularul să nu se golească. */
      valori: ValoriOferta;
    }
  | null;

export async function cereOferta(_inainte: StareOferta, formular: FormData): Promise<StareOferta> {
  const valori = Object.fromEntries(
    campuriOferta.map((camp) => {
      const valoare = formular.get(camp);
      return [camp, typeof valoare === "string" ? valoare.slice(0, 5000) : ""];
    }),
  ) as ValoriOferta;

  // câmp ascuns pe care numai un robot îl completează: primește același răspuns, fără urme
  if (formular.get("site_web")) return { ok: true, telefon: valori.telefon.slice(0, 30) };

  const verificat = valideazaCerere(valori);
  if (verificat.erori) return { ok: false, erori: verificat.erori, valori };
  const { date } = verificat;

  const chei = [
    [`oferta-ip:${adresaClient(await headers())}`, 8],
    [`oferta-tel:${date.telefon}`, 3],
    // antetul de adresă se poate falsifica: o limită și pentru tot site-ul
    ["oferta-toate", 60],
  ] as const;
  if (chei.some(([cheie, maxim]) => preaMulte(cheie, maxim))) return { ok: false, erori: {}, general: "preaMulte", valori };
  // se numără înainte de lucru: cereri simultane nu trec toate
  chei.forEach(([cheie]) => noteaza(cheie));

  try {
    const cerere = await noteazaCerereOferta(date);
    // după răspuns: o problemă la email nu atinge cererea deja scrisă
    if (cerere) after(() => notificaCerereOferta(cerere));
  } catch (eroare) {
    // fără obiectul întreg: conține datele persoanei de contact
    console.error("Cererea de ofertă nu a reușit:", (eroare as { code?: string }).code ?? (eroare as Error).name);
    return { ok: false, erori: {}, general: "general", valori };
  }
  return { ok: true, telefon: date.telefon };
}
