/**
 * Câmpurile mesajului de pe /contact, verificate pe server. Funcție pură: ce
 * primește vine de la oricine.
 */
import { curat } from "../comenzi/formular.ts";
import { emailValid } from "../comenzi/reguli.ts";
import { curatMesaj, MAXIM_MESAJ } from "../companii/formular.ts";
import { normalizeazaTelefon } from "../date/telefon.ts";

/** În ordinea de pe ecran. */
export const campuriContact = ["nume", "contact", "mesaj"] as const;
export type CampContact = (typeof campuriContact)[number];

export function valideazaMesaj(
  intrare: Partial<Record<CampContact, unknown>>,
): { date: Record<CampContact, string>; erori?: undefined } | { date?: undefined; erori: Partial<Record<CampContact, CampContact>> } {
  const nume = curat(intrare.nume, 80);
  const scris = curat(intrare.contact, 201);
  // cu @ e email, altfel trebuie să fie un număr de telefon
  const contact = scris.includes("@") ? (emailValid(scris) ? scris : null) : normalizeazaTelefon(scris);
  const mesaj = curatMesaj(intrare.mesaj);

  const erori: Partial<Record<CampContact, CampContact>> = {};
  if (nume.length < 2 || !/\p{L}/u.test(nume)) erori.nume = "nume";
  if (!contact) erori.contact = "contact";
  if (mesaj.length < 2 || mesaj.length > MAXIM_MESAJ) erori.mesaj = "mesaj";

  if (Object.keys(erori).length) return { erori };
  return { date: { nume, contact: contact!, mesaj } };
}
