"use server";
/**
 * Trimiterea comenzii. Adresă publică: nimic din ce primește nu e de încredere.
 */
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { tiparSlug } from "@/config/rute";
import { valoareCurata, type Atribuire } from "@/lib/analiza/adresa";
import { noteazaEsec as noteaza, preaMulte, scade } from "@/lib/auth/limita";
import { MAXIM_BUCATI, MAXIM_LINII } from "@/lib/cos/reguli";
import { eticheteComanda, trimiteComandaSite, type RefuzComanda } from "@/lib/date/comanda-publica";
import { adresaClient } from "@/lib/http/adresa";
import { notificaComanda } from "@/lib/notificari";
import { valideazaComanda, type CampComanda, type EroareCamp, type FormularComandaSite } from "./formular";

export type IntrareComanda = FormularComandaSite & {
  /** Cheia de idempotență, aceeași la o trimitere repetată. */
  cheie: string;
  linii: { slug: string; cantitate: number }[];
  /** Totalul văzut, cu livrare și garanție, în bani. */
  total: number;
  /** Câmp ascuns pe care numai un robot îl completează. */
  control: string;
  /** Limba paginii, pentru emailul de confirmare. */
  limba?: string;
  /** Parametrii de campanie; browserul îi trimite numai cu acordul pentru analiză. */
  atribuire?: Atribuire;
};

export type RaspunsComanda =
  | { ok: true; cheie: string }
  | { ok: false; erori?: Partial<Record<CampComanda, EroareCamp>>; refuz?: RefuzComanda | { cod: "preaMulte"; detalii: "" } };

const schema = z.object({
  cheie: z.string().regex(/^[A-Za-z0-9-]{16,64}$/),
  linii: z
    .array(z.object({ slug: z.string().regex(tiparSlug), cantitate: z.number().int().min(1).max(MAXIM_BUCATI) }))
    .min(1)
    .max(MAXIM_LINII),
  total: z.number().int().min(0),
  control: z.literal(""),
  limba: z.enum(["ro", "ru"]).catch("ro"),
  // o valoare stricată nu oprește comanda
  atribuire: z
    .object({ sursa: z.string().nullable(), mediu: z.string().nullable(), campanie: z.string().nullable() })
    .transform((a) => ({ sursa: valoareCurata(a.sursa), mediu: valoareCurata(a.mediu), campanie: valoareCurata(a.campanie) }))
    .optional()
    .catch(undefined),
});

export async function trimiteComanda(intrare: IntrareComanda): Promise<RaspunsComanda> {
  const general: RaspunsComanda = { ok: false, refuz: { cod: "general", detalii: "" } };
  const forma = schema.safeParse(intrare);
  if (!forma.success) return general;
  const verificat = valideazaComanda(intrare);
  if (verificat.erori) return { ok: false, erori: verificat.erori };
  const { date } = verificat;

  const chei = [
    [`comanda-ip:${adresaClient(await headers())}`, 15],
    [`comanda-tel:${date.telefon}`, 8],
    // adresele se pot schimba: o limită și pentru tot site-ul
    ["comanda-toate", 200],
  ] as const;
  if (chei.some(([cheie, maxim]) => preaMulte(cheie, maxim))) return { ok: false, refuz: { cod: "preaMulte", detalii: "" } };
  // se numără înainte de lucru: cereri simultane nu trec toate
  chei.forEach(([cheie]) => noteaza(cheie));
  // limita pe tot site-ul ține numai de comenzile scrise: cererile refuzate nu o consumă
  const faraComanda = () => scade("comanda-toate");

  try {
    const rezultat = await trimiteComandaSite(date, forma.data);
    if (rezultat.refuz) {
      faraComanda();
      return { ok: false, refuz: rezultat.refuz };
    }
    const { comanda, noua } = rezultat;
    if (!noua) faraComanda();
    else {
      for (const eticheta of await eticheteComanda(comanda)) updateTag(eticheta);
      // după răspuns: o problemă la email nu atinge comanda deja scrisă
      after(() => notificaComanda(comanda));
    }
    return { ok: true, cheie: comanda.cheiePublica };
  } catch (eroare) {
    faraComanda();
    // fără obiectul întreg: poate conține datele clientului
    console.error("Comanda de pe site nu a reușit:", (eroare as { code?: string }).code ?? (eroare as Error).name);
    return general;
  }
}
