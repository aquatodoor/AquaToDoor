import { existsSync, readdirSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { fisiereFaraLimba, prefixeFaraLimba } from "../config/rute";

/** Ce nu e în listă este rescris de Proxy spre /ro și dă 404. */
test("fiecare fișier servit din rădăcină este în registru", () => {
  // git nu păstrează dosare goale, deci public/ poate lipsi
  const publice = existsSync("public") ? readdirSync("public", { withFileTypes: true }) : [];
  for (const intrare of publice) {
    if (intrare.isDirectory()) expect(prefixeFaraLimba).toContain(intrare.name);
    else expect(fisiereFaraLimba).toContain(`/${intrare.name}`);
  }

  const metadata: Record<string, string> = {
    "sitemap.ts": "/sitemap.xml",
    "robots.ts": "/robots.txt",
    "manifest.ts": "/manifest.webmanifest",
    "favicon.ico": "/favicon.ico",
    "icon.svg": "/icon.svg",
    "icon.tsx": "/icon",
    "apple-icon.tsx": "/apple-icon",
  };
  for (const fisier of readdirSync("app")) {
    if (metadata[fisier]) expect(fisiereFaraLimba).toContain(metadata[fisier]);
  }
});
