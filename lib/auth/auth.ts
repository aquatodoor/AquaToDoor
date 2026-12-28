import "server-only";
/**
 * Autentificarea panoului (docs/arhitectura.md, secțiunea 6): email, parolă și
 * cod din aplicație. Nu există înregistrare publică și nici rute HTTP de
 * autentificare: totul trece prin acțiunile de server ale panoului.
 */
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { site } from "@/config/site";
import { panou } from "@/dictionare/panou";
import { prisma } from "@/lib/date/client";
import { PAROLA_MINIMA, PREFIX_COOKIE } from "./constante";

const productie = process.env.MEDIU === "productie";

export const auth = betterAuth({
  appName: panou.titlu,
  baseURL: productie ? `https://${site.domeniu.principal}` : "http://localhost:3000",
  secret: process.env.SECRET_AUTH,
  database: prismaAdapter(prisma, { provider: "mongodb" }),
  telemetry: { enabled: false },
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: PAROLA_MINIMA },
  user: {
    additionalFields: {
      rol: { type: "string", input: false, defaultValue: "OPERATOR" },
      activ: { type: "boolean", input: false, defaultValue: true },
      esteTest: { type: "boolean", input: false, defaultValue: false },
    },
  },
  session: { expiresIn: 12 * 60 * 60, updateAge: 60 * 60 },
  advanced: {
    database: { generateId: false },
    cookiePrefix: PREFIX_COOKIE,
    useSecureCookies: productie,
  },
  // nextCookies trebuie să fie ultimul: scrie cookie-urile din acțiunile de server
  plugins: [twoFactor({ issuer: `${site.domeniu.principal} panou` }), nextCookies()],
});
