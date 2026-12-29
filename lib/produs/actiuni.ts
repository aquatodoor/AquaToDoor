"use server";
/**
 * „Comandă într-un click”: nume și telefon, fără adresă. Nu este o comandă și nu
 * scade stocul: operatorul sună și o trece în panou. Adresă publică, deci nimic
 * din ce primește nu e de încredere.
 */
import { headers } from "next/headers";
import { after } from "next/server";
import { tiparSlug } from "@/config/rute";
import { ro } from "@/dictionare/ro";
import { ru } from "@/dictionare/ru";
import { noteazaEsec as noteaza, preaMulte } from "@/lib/auth/limita";
import { noteazaMesaj } from "@/lib/date/cereri";
import { socotesteCos } from "@/lib/date/cos";
import { getProdus } from "@/lib/date/produse";
import { normalizeazaTelefon } from "@/lib/date/telefon";
import { adresaClient } from "@/lib/http/adresa";
import { notificaCerere } from "@/lib/notificari";
import { formatLei } from "@/lib/preturi/format";
import { MAXIM_PE_PAGINA } from "@/lib/preturi/produs";

export type StareCerereRapida =
  | { ok: true; telefon: string }
  | {
      ok: false;
      erori: Partial<Record<"nume" | "telefon" | "general", string>>;
      /** Ce a scris omul, ca formularul să nu se golească. */
      valori: { nume: string; telefon: string };
    }
  | null;

export async function comandaIntrUnClick(_inainte: StareCerereRapida, formular: FormData): Promise<StareCerereRapida> {
  const camp = (cheie: string) => {
    const valoare = formular.get(cheie);
    return typeof valoare === "string" ? valoare.trim().slice(0, 200) : "";
  };
  const limba = camp("limba") === "ru" ? "ru" : "ro";
  const t = (limba === "ru" ? ru : ro).produs.rapida;
  const valori = { nume: camp("nume"), telefon: camp("telefon") };
  const refuz = (erori: Partial<Record<"nume" | "telefon" | "general", string>>): StareCerereRapida => ({ ok: false, erori, valori });

  // câmp ascuns pe care numai un robot îl completează: primește același răspuns, fără urme
  if (camp("site_web")) return { ok: true, telefon: valori.telefon };

  const telefon = normalizeazaTelefon(valori.telefon);
  const nume = valori.nume.replace(/\s+/g, " ").slice(0, 80);
  const erori = { ...(nume.length < 2 ? { nume: t.erori.nume } : {}), ...(telefon ? {} : { telefon: t.erori.telefon }) };
  if (!telefon || Object.keys(erori).length) return refuz(erori);

  const slug = camp("slug");
  const cantitate = Number(camp("cantitate"));
  if (!tiparSlug.test(slug) || !Number.isInteger(cantitate) || cantitate < 1 || cantitate > MAXIM_PE_PAGINA) {
    return refuz({ general: t.erori.general });
  }

  const ip = adresaClient(await headers());
  const chei = [
    [`cerere-ip:${ip}`, 10],
    [`cerere-tel:${telefon}`, 3],
    // antetul de adresă se poate falsifica: o limită și pentru tot site-ul
    ["cerere-toate", 100],
  ] as const;
  if (chei.some(([cheie, maxim]) => preaMulte(cheie, maxim))) return refuz({ general: t.erori.preaMulte });
  // încercarea se numără imediat: cu un await între verificare și numărare, cereri simultane ar trece toate
  chei.forEach(([cheie]) => noteaza(cheie));

  try {
    const produs = await getProdus(slug);
    const cos = produs ? await socotesteCos([{ slug, cantitate }]) : null;
    if (!produs || !cos?.linii.length) return refuz({ general: t.erori.epuizat });
    if (cos.linii[0].cantitate < cantitate) return refuz({ general: t.erori.stoc });
    // mesajul ajunge în panou, deci rămâne în română
    const mesaj = ro.produs.rapida.mesaj
      .replace("{n}", String(cantitate))
      .replace("{nume}", () => produs.nume)
      .replace("{sku}", () => produs.sku)
      .replace("{total}", formatLei(cos.produse))
      .replace("{cale}", `/produs/${slug}`);
    const cerere = await noteazaMesaj({ nume, contact: telefon, mesaj, esteTest: produs.esteTest });
    if (cerere) after(() => notificaCerere(cerere));
  } catch (eroare) {
    // fără obiectul întreg: poate conține numele și telefonul
    console.error("Cererea „Comandă într-un click” nu a reușit:", (eroare as { code?: string }).code ?? (eroare as Error).name);
    return refuz({ general: t.erori.general });
  }
  return { ok: true, telefon };
}
