/** Mediul testelor: altă bază, alt port și alt dosar decât cele de lucru. */
export const PORT_BAZA_GATA = 3212;
export const PAROLA_TEST = "parola-doar-pentru-teste-0001";

export const envTest = {
  MEDIU: "test",
  DATABASE_URL: "mongodb://127.0.0.1:27118/apa?replicaSet=rs0&directConnection=true&serverSelectionTimeoutMS=5000",
  DOSAR_IMAGINI: ".date-locale/imagini-test",
  SECRET_AUTH: "exemplu-secret-pentru-sesiuni-de-test-0001",
  SECRET_INTERN: "exemplu-secret-pentru-rute-interne-de-test-0001",
  SEED_PAROLA: PAROLA_TEST,
};
