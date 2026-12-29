"use server";
/** Intrarea, ieșirea, parola proprie și codul din aplicație. */
import { headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { toString as qr } from "qrcode";
import { panou as t } from "@/dictionare/panou";
import { auth } from "@/lib/auth/auth";
import { PAROLA_MINIMA } from "@/lib/auth/constante";
import { noteazaEsec, preaMulte, scade, uita } from "@/lib/auth/limita";
import { cereUtilizator, contValid } from "@/lib/auth/sesiune";
import { hex } from "@/lib/culoare";
import { prisma } from "@/lib/date/client";
import { adresaClient } from "@/lib/http/adresa";

type Esec = { ok: false; mesaj: string };
const esec = (mesaj: string): Esec => ({ ok: false, mesaj });

export async function intra(email: string, parola: string): Promise<{ ok: true; cod: boolean } | Esec> {
  const adresa = String(email).trim().toLowerCase().slice(0, 200);
  const antete = await headers();
  const ip = adresaClient(antete);
  if (preaMulte(`cont:${adresa}`, 8) || preaMulte(`ip:${ip}`, 30)) return esec(t.intrare.preaMulte);
  // se numără înainte de verificare: cu numărarea după, încercări simultane treceau toate
  noteazaEsec(`cont:${adresa}`);
  noteazaEsec(`ip:${ip}`);
  const gresit = () => esec(t.intrare.gresit);

  // un cont dezactivat sau de test în producție primește același răspuns ca o parolă greșită
  const cont = await prisma.user.findUnique({ where: { email: adresa } });
  if (cont && !contValid(cont)) return gresit();
  try {
    const raspuns = await auth.api.signInEmail({ body: { email: adresa, password: String(parola) }, headers: antete });
    uita(`cont:${adresa}`);
    scade(`ip:${ip}`);
    return { ok: true, cod: "twoFactorRedirect" in raspuns && Boolean(raspuns.twoFactorRedirect) };
  } catch (eroare) {
    unstable_rethrow(eroare);
    return gresit();
  }
}

export async function verificaCodul(cod: string): Promise<{ ok: true } | Esec> {
  const text = String(cod).replace(/\s/g, "").slice(0, 40);
  try {
    const cerere = { body: { code: text }, headers: await headers() };
    // 6 cifre din aplicație; orice altceva este un cod de rezervă
    if (/^\d{6}$/.test(text)) await auth.api.verifyTOTP(cerere);
    else await auth.api.verifyBackupCode(cerere);
    return { ok: true };
  } catch (eroare) {
    unstable_rethrow(eroare);
    const motiv = (eroare as { body?: { code?: string } }).body?.code;
    if (motiv === "ACCOUNT_TEMPORARILY_LOCKED") return esec(t.intrare.blocat);
    if (motiv === "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE" || motiv === "INVALID_TWO_FACTOR_COOKIE") return esec(t.intrare.reia);
    return esec(t.intrare.codGresit);
  }
}

export async function iesi() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/panou/intrare");
}

export async function schimbaParolaMea(actuala: string, noua: string): Promise<{ ok: true } | Esec> {
  await cereUtilizator({ permiteFara2fa: true });
  if (String(noua).length < PAROLA_MINIMA) return esec(t.cont.parolaScurta);
  try {
    await auth.api.changePassword({
      body: { currentPassword: String(actuala), newPassword: String(noua), revokeOtherSessions: true },
      headers: await headers(),
    });
    return { ok: true };
  } catch (eroare) {
    unstable_rethrow(eroare);
    return esec(t.cont.parolaGresita);
  }
}

export type PasCod = { qr: string; cheie: string; rezerve: string[] };

export async function incepeCodul(parola: string): Promise<({ ok: true } & PasCod) | Esec> {
  const utilizator = await cereUtilizator({ permiteFara2fa: true });
  // o sesiune lăsată deschisă nu poate înlocui codul deja configurat
  if (utilizator.are2fa) return esec(t.comun.eroareGenerala);
  try {
    const raspuns = await auth.api.enableTwoFactor({ body: { password: String(parola) }, headers: await headers() });
    if (raspuns.method !== "totp") return esec(t.comun.eroareGenerala);
    const { totpURI, backupCodes } = raspuns;
    const imagine = await qr(totpURI, { type: "svg", margin: 2, color: { dark: hex("ink"), light: hex("suprafata") } });
    return {
      ok: true,
      qr: `data:image/svg+xml;base64,${Buffer.from(imagine).toString("base64")}`,
      cheie: new URL(totpURI).searchParams.get("secret") ?? "",
      rezerve: backupCodes,
    };
  } catch (eroare) {
    unstable_rethrow(eroare);
    return esec(t.cont.parolaGresita);
  }
}

export async function confirmaCodul(cod: string): Promise<{ ok: true } | Esec> {
  await cereUtilizator({ permiteFara2fa: true });
  try {
    await auth.api.verifyTOTP({ body: { code: String(cod).replace(/\s/g, "") }, headers: await headers() });
    return { ok: true };
  } catch (eroare) {
    unstable_rethrow(eroare);
    return esec(t.cont.codGresit);
  }
}
