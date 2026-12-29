/**
 * Câmpurile cererii de ofertă de la firme, verificate pe server. Funcție pură:
 * ce primește vine de la oricine.
 */
import { curat } from "../comenzi/formular.ts";
import { emailValid } from "../comenzi/reguli.ts";
import { normalizeazaTelefon } from "../date/telefon.ts";

/** Câmpurile formularului, în ordinea de pe ecran. */
export const campuriOferta = ["companie", "idno", "persoana", "telefon", "email", "angajati", "mesaj"] as const;
export type CampOferta = (typeof campuriOferta)[number];

export const MAXIM_MESAJ = 1000;
export const MAXIM_ANGAJATI = 100_000;

export type CerereCurata = {
  companie: string;
  persoana: string;
  telefon: string;
  // `null`, nu lipsă: căutarea dublurilor în MongoDB nu găsește câmpuri nescrise
  idno: string | null;
  email: string | null;
  angajati: number | null;
  mesaj: string | null;
};

/** Mesajul își păstrează rândurile; restul caracterelor de control dispar. */
export function curatMesaj(valoare: unknown) {
  if (typeof valoare !== "string") return "";
  return (
    valoare
      // o valoare mult peste limită nu se mai prelucrează: tot peste limită rămâne
      .slice(0, MAXIM_MESAJ * 4)
      .split(/\r\n|\r|\n/)
      .map((rand) => curat(rand, MAXIM_MESAJ * 4))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

export function valideazaCerere(
  intrare: Partial<Record<CampOferta, unknown>>,
): { date: CerereCurata; erori?: undefined } | { date?: undefined; erori: Partial<Record<CampOferta, CampOferta>> } {
  const companie = curat(intrare.companie, 150);
  const persoana = curat(intrare.persoana, 80);
  const telefon = normalizeazaTelefon(curat(intrare.telefon, 30));
  const idno = curat(intrare.idno, 40).replace(/\s/g, "");
  const email = curat(intrare.email, 201);
  const angajati = curat(intrare.angajati, 20).replace(/\s/g, "");
  const mesaj = curatMesaj(intrare.mesaj);

  const erori: Partial<Record<CampOferta, CampOferta>> = {};
  if (companie.length < 2) erori.companie = "companie";
  // IDNO are 13 cifre
  if (idno && !/^\d{13}$/.test(idno)) erori.idno = "idno";
  if (persoana.length < 2 || !/\p{L}/u.test(persoana)) erori.persoana = "persoana";
  if (!telefon) erori.telefon = "telefon";
  if (email && !emailValid(email)) erori.email = "email";
  if (angajati && !(/^\d{1,6}$/.test(angajati) && Number(angajati) >= 1 && Number(angajati) <= MAXIM_ANGAJATI)) erori.angajati = "angajati";
  if (mesaj.length > MAXIM_MESAJ) erori.mesaj = "mesaj";

  if (Object.keys(erori).length) return { erori };
  return {
    date: {
      companie,
      persoana,
      telefon: telefon!,
      idno: idno || null,
      email: email || null,
      angajati: angajati ? Number(angajati) : null,
      mesaj: mesaj || null,
    },
  };
}
