/** Mediul testelor: altă bază, alt port și alt dosar decât cele de lucru. */
export const PORT_BAZA_GATA = 3212;
export const PAROLA_TEST = "parola-doar-pentru-teste-0001";

export const envTest = {
  MEDIU: "test",
  DATABASE_URL: "mongodb://127.0.0.1:27118/apa?replicaSet=rs0&directConnection=true&serverSelectionTimeoutMS=5000",
  DOSAR_IMAGINI: ".date-locale/imagini-test",
  // emailurile și mesajele testelor se scriu aici; cheile din .env.local nu se folosesc
  DOSAR_MESAJE: ".date-locale/mesaje-test",
  EMAIL_NOTIFICARI: "proprietar@example.test",
  // chei false: cu MEDIU="test" emailurile tot numai în fișiere ajung
  RESEND_API_KEY: "cheie-de-test",
  EMAIL_EXPEDITOR: "magazin@example.test",
  TELEGRAM_BOT_TOKEN: "",
  SECRET_AUTH: "exemplu-secret-pentru-sesiuni-de-test-0001",
  SECRET_INTERN: "exemplu-secret-pentru-rute-interne-de-test-0001",
  SEED_PAROLA: PAROLA_TEST,
  // ID fals: cererile spre Google sunt oprite sau înlocuite în teste
  GA4_ID: "G-TESTFALS00",
  GOOGLE_SITE_VERIFICATION: "token-fals-de-test",
};
