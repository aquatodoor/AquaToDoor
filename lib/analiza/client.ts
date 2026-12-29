/**
 * Google Analytics 4, numai în browser. Nimic nu se încarcă și nimic nu se
 * păstrează fără `GA4_ID` (next.config.ts) și fără acordul pentru analiză.
 * Evenimentele nu duc nume, telefon, email sau adresă.
 */
import { acordDat } from "@/lib/consimtamant";
import { atribuireDin, curataAdresa, type Atribuire } from "./adresa";

export const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "";

/** Stocarea folosită de analiză; toată se șterge la retragerea acordului. */
const CHEIE_UTM = "utm-v1";
const CHEIE_DE_TRIMIS = "ga-comanda";
const CHEIE_TRIMISE = "ga-comenzi";

type Fereastra = Window & { dataLayer?: unknown[] } & Record<`ga-disable-${string}`, boolean>;
const fereastra = () => window as unknown as Fereastra;

let pornit = false;
let oprit = false;

function gtag(...comanda: unknown[]) {
  void comanda;
  // biblioteca Google citește numai obiecte `arguments`, nu tablouri
  // eslint-disable-next-line prefer-rest-params
  (fereastra().dataLayer ??= []).push(arguments);
}

function porneste() {
  fereastra()[`ga-disable-${GA4_ID}`] = false;
  if (oprit) {
    oprit = false;
    gtag("consent", "update", { analytics_storage: "granted" });
  }
  if (pornit) return;
  pornit = true;
  gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  gtag("js", new Date());
  gtag("set", { page_location: curataAdresa(location.href), page_referrer: curataAdresa(document.referrer) });
  // vizualizările de pagină le trimitem noi, cu adresa curățată
  gtag("config", GA4_ID, {
    send_page_view: false,
    cookie_expires: 365 * 24 * 60 * 60,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
  document.head.append(script);
}

/** `false` când nu s-a trimis nimic: fără ID sau fără acord. */
export function trimite(eveniment: string, parametri: Record<string, unknown> = {}) {
  if (!GA4_ID || !acordDat("analiza")) return false;
  porneste();
  gtag("event", eveniment, { ...parametri, page_location: curataAdresa(location.href) });
  return true;
}

export function vedePagina() {
  if (!GA4_ID || !acordDat("analiza")) return;
  porneste();
  gtag("set", { page_location: curataAdresa(location.href) });
  trimite("page_view", { page_title: document.title });
}

/** Stocarea poate fi refuzată de browser; atunci analiza pierde doar un detaliu. */
function incearca<T>(lucru: () => T): T | null {
  try {
    return lucru();
  } catch {
    return null;
  }
}

export function opreste() {
  if (GA4_ID) fereastra()[`ga-disable-${GA4_ID}`] = true;
  if (pornit && !oprit) {
    oprit = true;
    gtag("consent", "update", { analytics_storage: "denied" });
  }
  // cookie-urile pot fi puse pe domeniu sau pe un domeniu de deasupra lui
  const parti = location.hostname.split(".");
  const domenii = ["", ...parti.map((_, i) => `; domain=.${parti.slice(i).join(".")}`)];
  for (const pereche of document.cookie.split(";")) {
    const nume = pereche.split("=")[0].trim();
    if (!/^_ga(_|$)/.test(nume)) continue;
    for (const domeniu of domenii) document.cookie = `${nume}=; max-age=0; path=/${domeniu}`;
  }
  incearca(() => {
    sessionStorage.removeItem(CHEIE_UTM);
    sessionStorage.removeItem(CHEIE_DE_TRIMIS);
    localStorage.removeItem(CHEIE_TRIMISE);
  });
}

// ---------- UTM ----------

/** Din adresa de intrare; rămâne în memorie până există acordul. */
const laIntrare = typeof window === "undefined" ? null : atribuireDin(location.search);

export function tineMinteAtribuirea() {
  if (laIntrare && acordDat("analiza")) incearca(() => sessionStorage.setItem(CHEIE_UTM, JSON.stringify(laIntrare)));
}

export function atribuireCurenta(): Atribuire | null {
  if (!acordDat("analiza")) return null;
  return incearca(() => JSON.parse(sessionStorage.getItem(CHEIE_UTM) ?? "null") as Atribuire | null) ?? laIntrare;
}

// ---------- Comerț ----------

type Linie = { slug: string; nume: string; cantitate: number; /** Bani, pentru toate bucățile. */ total: number };

export const lei = (bani: number) => Math.round(bani) / 100;

export const articole = (linii: Linie[]) =>
  linii.map((l) => ({ item_id: l.slug, item_name: l.nume, price: lei(l.total / l.cantitate), quantity: l.cantitate }));

export const comert = (bani: number, linii: Linie[]) => ({ currency: "MDL", value: lei(bani), items: articole(linii) });

const trimise = () => incearca(() => JSON.parse(localStorage.getItem(CHEIE_TRIMISE) ?? "[]") as string[]) ?? [];

/** La trimiterea reușită: confirmarea de după are de raportat această comandă. */
export function marcheazaComanda(cheie: string) {
  if (GA4_ID && acordDat("analiza")) incearca(() => sessionStorage.setItem(CHEIE_DE_TRIMIS, cheie));
}

export type Cumparare = { numar: number; total: number; costLivrare: number; garantii: number; linii: Linie[] };

/**
 * O singură dată: numai în fila care a trimis comanda, nu și la reîncărcare, la
 * întoarcere sau când linkul confirmării e deschis în altă parte.
 */
export function raporteazaCumpararea(cheie: string, c: Cumparare) {
  if (incearca(() => sessionStorage.getItem(CHEIE_DE_TRIMIS)) !== cheie) return;
  const vechi = trimise();
  if (!vechi.includes(cheie)) {
    const trimisa = trimite("purchase", {
      transaction_id: String(c.numar),
      ...comert(c.total - c.costLivrare - c.garantii, c.linii),
      shipping: lei(c.costLivrare),
    });
    if (!trimisa) return;
    incearca(() => localStorage.setItem(CHEIE_TRIMISE, JSON.stringify([...vechi, cheie].slice(-10))));
  }
  incearca(() => sessionStorage.removeItem(CHEIE_DE_TRIMIS));
}
