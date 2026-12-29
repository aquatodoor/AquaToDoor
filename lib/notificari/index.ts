import "server-only";
/**
 * Ce pleacă după o comandă: confirmarea clientului și anunțul proprietarului
 * (email și Telegram). Se cheamă după răspuns; un eșec se notează în jurnalul
 * serverului, iar comanda rămâne în panou.
 */
import { DE_COMPLETAT, site } from "@/config/site";
import { trimiteEmail } from "@/lib/email";
import { cerereOfertaProprietar, cerereProprietar, emailClient, emailProprietar, mesajProprietar, returClient, returProprietar, telegramCerereOferta, telegramComanda, type CerereOfertaNotificata, type ComandaNotificata, type ReturNotificat } from "./sabloane";
import { trimiteTelegram } from "./telegram";

const origine = () =>
  process.env.MEDIU === "productie" ? `https://${site.domeniu.principal}` : `http://localhost:${process.env.PORT || 3000}`;

/** Unde primește proprietarul anunțurile. */
function adresaProprietar() {
  const adresa = process.env.EMAIL_NOTIFICARI || site.contact.email;
  return adresa && adresa !== DE_COMPLETAT ? adresa : null;
}

async function trimite(lucrari: [string, Promise<unknown> | null][]) {
  const rezultate = await Promise.allSettled(lucrari.map(([, lucru]) => lucru));
  rezultate.forEach((r, i) => {
    if (r.status === "rejected") console.error(`Notificarea „${lucrari[i][0]}” nu a plecat: ${(r.reason as Error).message}`);
  });
}

function catreProprietar(continut: { subiect: string; text: string; html: string }, cheie: string) {
  const catre = adresaProprietar();
  if (catre) return trimiteEmail({ ...continut, catre, cheie });
  console.error("EMAIL_NOTIFICARI lipsește: proprietarul nu primește emailul.");
  return null;
}

export async function notificaComanda(comanda: ComandaNotificata) {
  const de = origine();
  await trimite([
    ["client", comanda.email ? trimiteEmail({ ...emailClient(comanda, de), catre: comanda.email, cheie: `client-${comanda.id}` }) : null],
    ["proprietar", catreProprietar(emailProprietar(comanda, de), `proprietar-${comanda.id}`)],
    ["telegram", trimiteTelegram(telegramComanda(comanda, de))],
  ]);
}

type MesajPrimit = { id: string; nume: string; contact: string; mesaj: string };

/** Email și Telegram cu același text, numai proprietarului. */
async function anunta(continut: { subiect: string; text: string; html: string }, cheie: string) {
  await trimite([
    ["proprietar", catreProprietar(continut, cheie)],
    ["telegram", trimiteTelegram(continut.text)],
  ]);
}

/** „Comandă într-un click”. */
export const notificaCerere = (cerere: MesajPrimit) => anunta(cerereProprietar(cerere, origine()), `cerere-${cerere.id}`);

/** Formularul de pe /contact. */
export const notificaMesaj = (mesaj: MesajPrimit) => anunta(mesajProprietar(mesaj, origine()), `contact-${mesaj.id}`);

/** Numai proprietarului: adresa scrisă în formular nu primește nimic de la noi. */
export async function notificaCerereOferta(cerere: CerereOfertaNotificata) {
  const de = origine();
  await trimite([
    ["proprietar", catreProprietar(cerereOfertaProprietar(cerere, de), `oferta-${cerere.id}`)],
    ["telegram", trimiteTelegram(telegramCerereOferta(cerere, de))],
  ]);
}

/**
 * Anunțul proprietarului și confirmarea de primire, pe care Codul civil
 * (art. 1062) o cere când revocarea se trimite prin formularul de pe site.
 */
export async function notificaRetur(cerere: ReturNotificat) {
  const de = origine();
  const proprietar = returProprietar(cerere, de);
  await trimite([
    ["client", trimiteEmail({ ...returClient(cerere), catre: cerere.email, cheie: `retur-client-${cerere.id}` })],
    ["proprietar", catreProprietar(proprietar, `retur-${cerere.id}`)],
    ["telegram", trimiteTelegram(`${proprietar.subiect}\n${de}/panou/retururi/${cerere.id}`)],
  ]);
}
