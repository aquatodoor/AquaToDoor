/**
 * Câmpurile cererii de retur de pe /livrare-si-returnare, verificate pe server.
 * Funcție pură: ce primește vine de la oricine.
 */
import { curat } from "../comenzi/formular.ts";
import { emailValid } from "../comenzi/reguli.ts";
import { curatMesaj, MAXIM_MESAJ } from "../companii/formular.ts";
import { normalizeazaTelefon } from "../date/telefon.ts";

/** Codul civil, art. 1060 și 1057, 1064: aceeași durată la revocare, trimitere și restituire. */
export const ZILE_REVOCARE = 14;

export const tipuriRetur = ["revocare", "deteriorat"] as const;
export type TipRetur = (typeof tipuriRetur)[number];

/** În ordinea de pe ecran. */
export const campuriRetur = ["tip", "comanda", "telefon", "nume", "email", "produse", "motiv"] as const;
export type CampRetur = (typeof campuriRetur)[number];

export type CerereReturCurata = {
  tip: TipRetur;
  comandaNumar: number;
  telefon: string;
  nume: string;
  email: string;
  produse: string;
  motiv: string;
};

export function valideazaRetur(
  intrare: Partial<Record<CampRetur, unknown>>,
): { date: CerereReturCurata; erori?: undefined } | { date?: undefined; erori: Partial<Record<CampRetur, CampRetur>> } {
  const tip = tipuriRetur.find((t) => t === intrare.tip);
  // „nr. 1024” și un număr cu diez în față înseamnă același lucru
  const numar = curat(intrare.comanda, 20).replace(/^(nr\.?|#)\s*/i, "");
  const telefon = normalizeazaTelefon(curat(intrare.telefon, 30));
  const nume = curat(intrare.nume, 80);
  const email = curat(intrare.email, 201);
  const produse = curatMesaj(intrare.produse);
  const motiv = curatMesaj(intrare.motiv);

  const erori: Partial<Record<CampRetur, CampRetur>> = {};
  if (!tip) erori.tip = "tip";
  if (!/^[1-9]\d{0,8}$/.test(numar)) erori.comanda = "comanda";
  if (!telefon) erori.telefon = "telefon";
  if (nume.length < 2 || !/\p{L}/u.test(nume)) erori.nume = "nume";
  if (!emailValid(email)) erori.email = "email";
  if (produse.length < 2 || produse.length > MAXIM_MESAJ) erori.produse = "produse";
  // revocarea nu cere motiv; la un produs deteriorat trebuie spus ce s-a întâmplat
  if (motiv.length > MAXIM_MESAJ || (tip === "deteriorat" && motiv.length < 2)) erori.motiv = "motiv";

  if (Object.keys(erori).length) return { erori };
  return { date: { tip: tip!, comandaNumar: Number(numar), telefon: telefon!, nume, email, produse, motiv } };
}
