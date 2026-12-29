/**
 * Acordul vizitatorului pentru ce nu e strict necesar. Stă în `localStorage`, nu
 * într-un cookie: serverul nu are nevoie de el. Cât timp nu există o alegere,
 * totul e refuzat. Analiza și marketingul (Task 22) pornesc numai după
 * `useAcord(...)`; la retragere trebuie oprite și cookie-urile lor șterse.
 */
import { useSyncExternalStore } from "react";

export type CategorieAcord = "analiza" | "marketing";
export type Acord = Record<CategorieAcord, boolean>;

export const CHEIE_ACORD = "consimtamant-v1";
/** Se mărește când apare un instrument nou: acordul vechi nu îl acoperă. */
export const VERSIUNE_ACORD = 2;
/** După atât timp întrebăm din nou. */
export const LUNI_ACORD = 12;

type Stare = { alegere: (Acord & { la: number; v: number }) | null; redeschis: boolean };

const SERVER: Stare | null = null;
let stare: Stare | null = null;
const ascultatori = new Set<() => void>();

function dinStocare(): Stare["alegere"] {
  try {
    const s = JSON.parse(localStorage.getItem(CHEIE_ACORD) ?? "null") as Stare["alegere"];
    if (!s || s.v !== VERSIUNE_ACORD) return null;
    const expira = new Date(s.la);
    expira.setMonth(expira.getMonth() + LUNI_ACORD);
    if (!(expira.getTime() > Date.now())) return null;
    return { v: s.v, la: s.la, analiza: s.analiza === true, marketing: s.marketing === true };
  } catch {
    return null;
  }
}

const citeste = () => (stare ??= { alegere: dinStocare(), redeschis: false });

function pune(noua: Stare) {
  stare = noua;
  ascultatori.forEach((f) => f());
}

export function alege(acord: Acord) {
  const alegere = { ...acord, v: VERSIUNE_ACORD, la: Date.now() };
  try {
    localStorage.setItem(CHEIE_ACORD, JSON.stringify(alegere));
  } catch {
    // stocare refuzată: alegerea ține cât pagina
  }
  pune({ alegere, redeschis: false });
}

/** Din subsol: arată din nou întrebarea. */
export const redeschide = () => pune({ ...citeste(), redeschis: true });

function aboneaza(f: () => void) {
  ascultatori.add(f);
  const altaFila = (e: StorageEvent) => {
    if (e.key === CHEIE_ACORD || e.key === null) pune({ alegere: dinStocare(), redeschis: false });
  };
  window.addEventListener("storage", altaFila);
  return () => {
    ascultatori.delete(f);
    window.removeEventListener("storage", altaFila);
  };
}

/** În afara randării (evenimente, trimiteri); numai în browser. */
export const acordDat = (categorie: CategorieAcord) => citeste().alegere?.[categorie] === true;

/** `null` pe server și la prima randare. */
export const useStareAcord = () => useSyncExternalStore(aboneaza, citeste, () => SERVER);

export const useAcord = (categorie: CategorieAcord) => useStareAcord()?.alegere?.[categorie] === true;
