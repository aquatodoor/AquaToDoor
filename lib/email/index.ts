import "server-only";
/**
 * Trimiterea emailurilor (Resend). Fără cheie, sau în teste, mesajul nu pleacă
 * nicăieri: se scrie în `.date-locale/email`, unde poate fi deschis.
 */
import { scrieLocal } from "@/lib/notificari/local";

export type Email = {
  catre: string;
  subiect: string;
  text: string;
  html: string;
  /** Aceeași cheie nu trimite de două ori. */
  cheie: string;
};

export async function trimiteEmail({ catre, subiect, text, html, cheie }: Email) {
  const { MEDIU, RESEND_API_KEY, EMAIL_EXPEDITOR } = process.env;
  if (MEDIU !== "test" && RESEND_API_KEY && EMAIL_EXPEDITOR) {
    const raspuns = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${RESEND_API_KEY}`, "content-type": "application/json", "idempotency-key": cheie },
      body: JSON.stringify({ from: EMAIL_EXPEDITOR, to: [catre], subject: subiect, text, html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!raspuns.ok) throw new Error(`Resend a răspuns ${raspuns.status}`);
    return;
  }
  // în producție, lipsa cheii nu trebuie să treacă drept trimitere
  if (MEDIU === "productie") throw new Error("RESEND_API_KEY sau EMAIL_EXPEDITOR lipsește");
  await scrieLocal("email", { json: JSON.stringify({ catre, subiect, text, cheie }, null, 2), html });
}
