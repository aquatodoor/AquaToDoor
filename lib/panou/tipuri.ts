/**
 * Descrierea formularelor din panou. Este trimisă și browserului, deci conține
 * numai date simple; validarea este în valideaza.ts, pe server.
 */
import type { Rol } from "../roluri.ts";
import type { DosarStocare } from "../stocare/index.ts";

export type Optiune = { valoare: string; eticheta: string };

/** Liste de opțiuni citite din baza de date. */
export type SursaOptiuni = "categorii" | "produse" | "oferte" | "autori" | "categoriiBlog" | "companii";

type Baza = {
  nume: string;
  eticheta: string;
  ajutor?: string;
  obligatoriu?: boolean;
  /** Cine poate schimba câmpul, dacă e mai restrâns decât secțiunea. */
  scriu?: Rol[];
  /** Se alege o singură dată, la adăugare. */
  doarLaCreare?: boolean;
  /** Apare numai când alt câmp are una dintre valori. */
  arataDaca?: { camp: string; valori: string[] };
  /** Ocupă un singur loc din două pe ecranele late. */
  scurt?: boolean;
};

export type Camp = Baza &
  (
    | { tip: "text"; maxim?: number; faraSpatii?: boolean }
    | { tip: "textLung"; randuri?: number }
    | { tip: "slug"; sursa: string; prefix: string }
    | { tip: "bani" }
    | { tip: "intreg"; min?: number; max?: number; implicit?: number }
    | { tip: "numar"; min?: number; max?: number }
    | { tip: "bifa"; implicit?: boolean }
    | { tip: "alegere"; optiuni: Optiune[] | SursaOptiuni; implicit?: string }
    | { tip: "alegeri"; optiuni: Optiune[] | SursaOptiuni }
    | { tip: "dataOra" }
    | { tip: "data" }
    | { tip: "imagine"; dosar: DosarStocare }
    | { tip: "imagini"; dosar: DosarStocare }
    | { tip: "document" }
    | { tip: "lista"; campuri: Camp[] }
    | { tip: "textLista" }
    | { tip: "zile" }
    | { tip: "grup"; campuri: Camp[] }
    | { tip: "seo"; campNume: string; campDescriere: string; prefix: string }
  );

export type SectiuneFormular = { titlu: string; ajutor?: string; campuri: Camp[] };

export type Imagine = {
  cheie: string;
  latime: number;
  inaltime: number;
  alt: string;
  altRu?: string | null;
  provizorie?: boolean;
};

export type Valoare = string | boolean | number[] | string[] | Imagine | Imagine[] | Valori[] | Valori | null;
export type Valori = { [nume: string]: Valoare };

export const esteVizibil = (camp: Camp, valori: Valori) =>
  !camp.arataDaca || camp.arataDaca.valori.includes(String(valori[camp.arataDaca.camp] ?? ""));

/** Valoarea cu care pornește un câmp gol. */
export function valoareGoala(camp: Camp): Valoare {
  switch (camp.tip) {
    case "bifa":
      return camp.implicit ?? false;
    case "alegere":
      return camp.implicit ?? "";
    case "intreg":
      return camp.implicit === undefined ? "" : String(camp.implicit);
    case "alegeri":
    case "zile":
    case "imagini":
    case "lista":
      return [];
    case "imagine":
      return null;
    case "grup":
      return Object.fromEntries(camp.campuri.map((c) => [c.nume, valoareGoala(c)]));
    case "seo":
      return { titlu: "", descriere: "", imagineOg: "" };
    default:
      return "";
  }
}

export const valoriGoale = (campuri: Camp[]): Valori =>
  Object.fromEntries(campuri.map((c) => [c.nume, valoareGoala(c)]));
