/**
 * Rolurile panoului (docs/arhitectura.md, secțiunea 6). Descrierea este aici o
 * singură dată; verificarea se face pe server, în fiecare operație.
 */
export const roluri = ["ADMINISTRATOR", "EDITOR", "OPERATOR"] as const;
export type Rol = (typeof roluri)[number];

const A: Rol = "ADMINISTRATOR";
const E: Rol = "EDITOR";
const O: Rol = "OPERATOR";

export const drept = {
  /** Produse, categorii, oferte, bannere: toți le văd. */
  catalogVede: [A, E, O],
  texte: [A, E],
  preturi: [A],
  stoc: [A, O],
  /** Comenzi, clienți, firme, cereri. */
  vanzare: [A, O],
  /** Articole, pagini, redirecturi. */
  continut: [A, E],
  /** Zone de livrare, setări, utilizatori, jurnal. */
  administrare: [A],
} satisfies Record<string, Rol[]>;

export const are = (rol: Rol, permise: readonly Rol[]) => permise.includes(rol);
