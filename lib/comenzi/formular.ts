/**
 * Câmpurile comenzii de pe site. Aceeași funcție le verifică în browser (ca
 * greșelile să apară imediat) și pe server, unde verificarea contează.
 */
import { normalizeazaTelefon } from "../date/telefon.ts";
import { metodeDisponibile, type Metoda } from "../plati/index.ts";
import { emailValid } from "./reguli.ts";

export type FormularComandaSite = {
  persoana: "fizica" | "companie";
  nume: string;
  telefon: string;
  email: string;
  localitate: string;
  strada: string;
  detalii: string;
  data: string;
  interval: string;
  plata: string;
  denumire: string;
  idno: string;
  codTva: string;
  adresaJuridica: string;
};

/** Câmpurile care pot fi greșite, în ordinea de pe ecran. */
export const campuriComanda = [
  "denumire",
  "idno",
  "codTva",
  "adresaJuridica",
  "nume",
  "telefon",
  "email",
  "localitate",
  "strada",
  "detalii",
  "data",
  "interval",
  "plata",
] as const;
export type CampComanda = (typeof campuriComanda)[number];
/** Cheile mesajelor din dicționar; `emailFirma` = firma nu poate primi factura. */
export type EroareCamp = CampComanda | "emailFirma";

export type ComandaCurata = Omit<FormularComandaSite, "persoana" | "plata"> & {
  firma: boolean;
  plata: Metoda;
};

/** Text pe un rând, fără caractere de control, tăiat la lungimea maximă. */
export const curat = (valoare: unknown, maxim: number) =>
  typeof valoare === "string"
    ? valoare
        .replace(/[\p{Cc}\p{Cf}\s]+/gu, " ")
        .trim()
        .slice(0, maxim)
    : "";

export function valideazaComanda(
  intrare: Partial<Record<keyof FormularComandaSite, unknown>>,
): { date: ComandaCurata; erori?: undefined } | { date?: undefined; erori: Partial<Record<CampComanda, EroareCamp>> } {
  const firma = intrare.persoana === "companie";
  const date = {
    nume: curat(intrare.nume, 80),
    telefon: normalizeazaTelefon(curat(intrare.telefon, 30)) ?? "",
    email: curat(intrare.email, 200),
    localitate: curat(intrare.localitate, 100),
    strada: curat(intrare.strada, 200),
    detalii: curat(intrare.detalii, 300),
    data: curat(intrare.data, 10),
    interval: curat(intrare.interval, 20),
    denumire: firma ? curat(intrare.denumire, 150) : "",
    idno: firma ? curat(intrare.idno, 20).replace(/\s/g, "") : "",
    codTva: firma ? curat(intrare.codTva, 20).replace(/\s/g, "") : "",
    adresaJuridica: firma ? curat(intrare.adresaJuridica, 200) : "",
  };
  const plata = metodeDisponibile(firma).find((m) => m === intrare.plata);

  const erori: Partial<Record<CampComanda, EroareCamp>> = {};
  if (firma) {
    if (date.denumire.length < 2) erori.denumire = "denumire";
    // IDNO are 13 cifre
    if (!/^\d{13}$/.test(date.idno)) erori.idno = "idno";
    if (date.codTva && !/^[A-Za-z0-9-]{4,15}$/.test(date.codTva)) erori.codTva = "codTva";
  }
  if (date.nume.length < 2 || !/\p{L}/u.test(date.nume)) erori.nume = "nume";
  if (!date.telefon) erori.telefon = "telefon";
  if (date.email && !emailValid(date.email)) erori.email = "email";
  else if (firma && !date.email) erori.email = "emailFirma";
  if (!date.localitate) erori.localitate = "localitate";
  if (date.strada.length < 3) erori.strada = "strada";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date.data)) erori.data = "data";
  if (!date.interval) erori.interval = "interval";
  if (!plata) erori.plata = "plata";

  return Object.keys(erori).length ? { erori } : { date: { ...date, firma, plata: plata! } };
}
