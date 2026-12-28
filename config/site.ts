/**
 * Singurul loc cu datele firmei, domeniile și limbile.
 *
 * Valorile pe care le știe numai proprietarul sunt marcate DE_COMPLETAT și
 * opresc `npm run check:launch`. Dacă un câmp nu se aplică (de exemplu firma nu
 * e plătitoare de TVA sau nu are Viber), se lasă șir gol: "".
 *
 * Fișierul este citit și de scripturile rulate direct cu Node, deci nu importă nimic.
 */
export const DE_COMPLETAT = "[DE COMPLETAT]";

export const site = {
  brand: {
    nume: DE_COMPLETAT,
  },
  domeniu: {
    /** Singurul domeniu cu conținut indexabil. */
    principal: "apapotabila.md",
    /** Redirecționează permanent spre cel principal. */
    secundare: ["aquatodoor.md"],
  },
  limbi: {
    /** Fără prefix în URL. */
    implicita: "ro",
    /** Rusa se publică la /ru după ce e adăugată aici (Task 25). */
    active: ["ro"],
  },
  contact: {
    telefon: DE_COMPLETAT,
    email: DE_COMPLETAT,
    program: DE_COMPLETAT,
    adresaPunctLucru: DE_COMPLETAT,
  },
  retele: {
    facebook: DE_COMPLETAT,
    instagram: DE_COMPLETAT,
    viber: DE_COMPLETAT,
    telegram: DE_COMPLETAT,
    whatsapp: DE_COMPLETAT,
  },
  juridic: {
    denumire: DE_COMPLETAT,
    idno: DE_COMPLETAT,
    adresa: DE_COMPLETAT,
    codTva: DE_COMPLETAT,
  },
};
