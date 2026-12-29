"use server";
/**
 * Mesajul de pe /contact. Adresă publică: nimic din ce primește nu e de
 * încredere. Apare în panou, la „Mesaje”, și pleacă spre proprietar.
 */
import { headers } from "next/headers";
import { after } from "next/server";
import { noteazaEsec as noteaza, preaMulte } from "@/lib/auth/limita";
import { noteazaMesaj } from "@/lib/date/cereri";
import { adresaClient } from "@/lib/http/adresa";
import { notificaMesaj } from "@/lib/notificari";
import { campuriContact, valideazaMesaj, type CampContact } from "./formular";

export type StareContact =
  | { ok: true; contact: string }
  | {
      ok: false;
      erori: Partial<Record<CampContact, CampContact>>;
      general?: "preaMulte" | "general";
      /** Ce a scris omul, ca formularul să nu se golească. */
      valori: Record<CampContact, string>;
    }
  | null;

export async function trimiteMesaj(_inainte: StareContact, formular: FormData): Promise<StareContact> {
  const valori = Object.fromEntries(
    campuriContact.map((camp) => {
      const valoare = formular.get(camp);
      return [camp, typeof valoare === "string" ? valoare.slice(0, 5000) : ""];
    }),
  ) as Record<CampContact, string>;

  // câmp ascuns pe care numai un robot îl completează: primește același răspuns, fără urme
  if (formular.get("site_web")) return { ok: true, contact: valori.contact.slice(0, 200) };

  const verificat = valideazaMesaj(valori);
  if (verificat.erori) return { ok: false, erori: verificat.erori, valori };
  const { date } = verificat;

  const chei = [
    [`contact-ip:${adresaClient(await headers())}`, 10],
    [`contact-cine:${date.contact.toLowerCase()}`, 3],
    // antetul de adresă se poate falsifica: o limită și pentru tot site-ul
    ["contact-toate", 60],
  ] as const;
  if (chei.some(([cheie, maxim]) => preaMulte(cheie, maxim))) return { ok: false, erori: {}, general: "preaMulte", valori };
  // se numără înainte de lucru: cereri simultane nu trec toate
  chei.forEach(([cheie]) => noteaza(cheie));

  try {
    const mesaj = await noteazaMesaj({ ...date, esteTest: false });
    // după răspuns: o problemă la email nu atinge mesajul deja scris
    if (mesaj) after(() => notificaMesaj(mesaj));
  } catch (eroare) {
    // fără obiectul întreg: conține datele celui care scrie
    console.error("Mesajul de contact nu a reușit:", (eroare as { code?: string }).code ?? (eroare as Error).name);
    return { ok: false, erori: {}, general: "general", valori };
  }
  return { ok: true, contact: date.contact };
}
