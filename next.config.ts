import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";
import { verificaMediu } from "./lib/mediu";

// Next.js a încărcat deja fișierele .env când evaluează configurarea.
verificaMediu();

const MINUT = 60;
const ORA = 60 * MINUT;
const ZI = 24 * ORA;

/**
 * Paginile sunt statice, deci scripturile inline ale Next.js nu pot primi nonce:
 * `'unsafe-inline'` rămâne, iar restul surselor sunt numai ale site-ului. Un
 * serviciu extern nou (hartă, analiză, plată) se adaugă aici.
 */
function politicaContinut() {
  const dezvoltare = process.env.NODE_ENV === "development";
  const stocare = process.env.R2_URL_PUBLIC ? ` ${new URL(process.env.R2_URL_PUBLIC).origin}` : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dezvoltare ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${stocare}`,
    `media-src 'self' blob:${stocare}`,
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

const antetSecuritate = [
  { key: "Content-Security-Policy", value: politicaContinut() },
  // browserul îl ia în seamă numai pe https
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/**
 * Numai pentru `next dev`: adresele acestui calculator din rețeaua locală, ca
 * site-ul să poată fi deschis de pe telefon. Se citesc la pornire, pentru că
 * routerul le poate schimba.
 */
const adreseLocale = Object.values(networkInterfaces())
  .flat()
  .filter((a) => a && a.family === "IPv4" && !a.internal)
  .map((a) => a!.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: adreseLocale,
  // imaginile randate: AVIF unde merge, iar scena de sus la calitate mai mare
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75, 85],
  },
  // pozele produselor de test se citesc de pe disc: trebuie să ajungă și pe server
  outputFileTracingIncludes: {
    "/media/*": ["./resurse/imagini-demo/**/*"],
    "/og/**": ["./resurse/imagini-demo/**/*"],
  },
  // slash-ul final îl scoate proxy.ts, în același redirect cu restul
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: antetSecuritate },
    // un slug schimbat și apoi readus: redirectul permanent nu trebuie ținut minte
    ...["/produs/:slug", "/produse/:slug", "/oferte/:slug", "/blog/:slug", "/blog/categorie/:slug"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "no-cache" }],
    })),
  ],
  cacheComponents: true,
  partialPrefetching: true,
  // docs/arhitectura.md, secțiunea 5
  cacheLife: {
    catalog: { stale: 5 * MINUT, revalidate: ORA, expire: 30 * ZI },
    // stale sub 5 minute scoate datele din App Shell, iar `next dev` dă eroare
    oferte: { stale: 5 * MINUT, revalidate: MINUT, expire: ORA },
    continut: { stale: 5 * MINUT, revalidate: ZI, expire: 365 * ZI },
    // lista de oferte din subsol: se împrospătează în fundal, fără cereri care așteaptă
    navigatie: { stale: 5 * MINUT, revalidate: 5 * MINUT, expire: 30 * ZI },
  },
  experimental: {
    agentFeedback: true,
    // Cele două layout-uri rădăcină nu au un not-found comun.
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
