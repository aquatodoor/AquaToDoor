/**
 * Datele structurate (JSON-LD, schema.org). Se pun în pagină cu
 * `<DateStructurate>` din componente/seo.
 *
 * Reguli, valabile și pentru ce se adaugă mai târziu:
 * - numai ce vede vizitatorul pe aceeași pagină; un câmp pe care pagina nu îl
 *   arată (livrare, retur, cod de produs) nu se trimite generatorului;
 * - datele de test și câmpurile `[DE COMPLETAT]` nu se publică;
 * - fără `Review` și `AggregateRating` cât timp nu există recenzii reale afișate;
 * - fără `FAQPage`.
 */
import { site } from "@/config/site";
import { completat, punct } from "@/lib/contacte";
import { faSlug } from "@/lib/slug";
import { urlFisier } from "@/lib/stocare/url";

export type Nod = { "@type": string; [cheie: string]: unknown };
type Site = typeof site;

/** Aceeași formă ca adresele canonice: pagina principală fără slash final. */
export const absolut = (cale: string) => `https://${site.domeniu.principal}${cale === "/" ? "" : cale}`;

const lei = (bani: number) => (bani / 100).toFixed(2);
const schema = (termen: string) => `https://schema.org/${termen}`;
const bucati = (volumMl: number, unitati: number) => ({
  "@type": "QuantitativeValue",
  value: (volumMl * unitati) / 1000,
  unitCode: "LTR",
});

/** Șterge câmpurile fără valoare, ca să nu apară `null` sau liste goale. */
function nod(tip: string, campuri: Record<string, unknown>): Nod {
  const pastrate = Object.entries(campuri).filter(
    ([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && !v.length),
  );
  return { "@type": tip, ...Object.fromEntries(pastrate) };
}

const idOrganizatie = () => `${absolut("/")}/#organizatie`;

/** Numele comercial sau, până e completat, domeniul. */
const numeFirma = (s: Site) => completat(s.brand.nume) ?? s.domeniu.principal;

/** Referința la vânzător sau editor de pe paginile care nu dau toate datele firmei. */
export const organizatieScurta = (s: Site = site) =>
  nod("OnlineStore", { "@id": idOrganizatie(), name: numeFirma(s), url: absolut("/") });

const adresa = (strada: string | undefined) =>
  strada ? nod("PostalAddress", { streetAddress: strada, addressCountry: "MD" }) : undefined;

/**
 * Firma. Datele de contact și juridice intră numai când pagina le arată
 * (`cuDateleFirmei`): prima pagină, unde subsolul le afișează. Ce se adaugă aici
 * se arată și în componente/magazin/Subsol.tsx.
 */
export function organizatie(s: Site = site, { cuDateleFirmei = false } = {}): Nod {
  const scurt = {
    ...organizatieScurta(s),
    logo: completat(s.brand.nume) ? absolut("/sigla.png") : undefined,
  };
  if (!cuDateleFirmei) return nod("OnlineStore", scurt);
  const telefon = completat(s.contact.telefon);
  const email = completat(s.contact.email);
  return nod("OnlineStore", {
    ...scurt,
    legalName: completat(s.juridic.denumire),
    taxID: completat(s.juridic.idno),
    vatID: completat(s.juridic.codTva),
    address: adresa(completat(s.juridic.adresa)),
    telephone: telefon,
    email,
    contactPoint: telefon || email ? nod("ContactPoint", { contactType: "customer service", telephone: telefon, email }) : undefined,
    sameAs: [s.retele.facebook, s.retele.instagram].filter((r) => r.startsWith("https://")),
  });
}

export const siteWeb = (s: Site = site): Nod =>
  nod("WebSite", {
    "@id": `${absolut("/")}/#site`,
    url: absolut("/"),
    name: numeFirma(s),
    inLanguage: s.limbi.implicita,
    publisher: { "@id": idOrganizatie() },
  });

/**
 * Magazinul fizic, pentru pagina care îi arată adresa (Task 18). `null` cât timp
 * nu există o adresă reală a unui punct de lucru.
 */
export function afacereLocala(s: Site = site): Nod | null {
  const strada = completat(s.contact.adresaPunctLucru);
  if (!strada) return null;
  const loc = punct(s.contact.coordonate);
  return nod("Store", {
    "@id": `${absolut("/")}/#magazin`,
    name: numeFirma(s),
    url: absolut("/contact"),
    address: adresa(strada),
    geo: loc ? nod("GeoCoordinates", { latitude: loc.lat, longitude: loc.lon }) : undefined,
    telephone: completat(s.contact.telefon),
    email: completat(s.contact.email),
    parentOrganization: organizatieScurta(s),
  });
}

/** Aceleași elemente ca în `<Breadcrumb>`; ultimul este pagina curentă. */
export function firimituri(elemente: { nume: string; href?: string }[]): Nod | null {
  // Google cere adresă la toate, în afară de ultimul
  const valide = elemente.filter((e, i) => e.href || i === elemente.length - 1);
  if (valide.length < 2) return null;
  return nod("BreadcrumbList", {
    itemListElement: valide.map((e, i) =>
      nod("ListItem", {
        position: i + 1,
        name: e.nume,
        item: e.href && i < valide.length - 1 ? absolut(e.href) : undefined,
      }),
    ),
  });
}

/** O pagină cu o listă: produse, oferte sau articole, în ordinea de pe ecran. */
export function paginaColectie(p: {
  cale: string;
  titlu: string;
  /** Numai un text care se vede pe pagină. */
  descriere?: string;
  elemente: { nume: string; cale: string; esteTest?: boolean }[];
}): Nod {
  const reale = p.elemente.filter((e) => !e.esteTest);
  return nod("CollectionPage", {
    "@id": `${absolut(p.cale)}#pagina`,
    url: absolut(p.cale),
    name: p.titlu,
    description: p.descriere,
    mainEntity: reale.length
      ? nod("ItemList", {
          numberOfItems: reale.length,
          itemListElement: reale.map((e, i) => nod("ListItem", { position: i + 1, name: e.nume, url: absolut(e.cale) })),
        })
      : undefined,
  });
}

/** Costul livrării, așa cum îl arată pagina. */
export type LivrareStructurata = {
  cost: number;
  /** Coduri ISO 3166-2 (de exemplu `MD-CU`); fără ele, toată țara. */
  regiuni?: string[];
  /** Zile de pregătire și de drum, minim și maxim; numai dacă pagina le arată. */
  pregatireZile?: [number, number];
  drumZile?: [number, number];
};

/** Politica de retur afișată. `zile: null` înseamnă că produsul nu se returnează. */
export type ReturStructurat = {
  zile: number | null;
  /** Calea paginii cu politica. */
  cale?: string;
  gratuit?: boolean;
  metoda?: "ReturnByMail" | "ReturnInStore" | "ReturnAtKiosk";
};

/** Localitățile din zonele de livrare care au un cod ISO 3166-2 sigur. */
const coduriRegiuni: Record<string, string> = { chisinau: "MD-CU", balti: "MD-BA" };

/**
 * Livrarea de declarat din zonele pe care le arată pagina: numai cele reale și
 * numai unde toate localitățile au un cod. Un cost fără regiune ar spune că
 * livrăm așa în toată țara.
 */
export function livrareDinZone(zone: { localitati: string[]; cost: number; esteTest: boolean }[]): LivrareStructurata[] {
  return zone.flatMap((z) => {
    const coduri = z.localitati.map((l) => coduriRegiuni[faSlug(l)]);
    if (z.esteTest || !coduri.length || coduri.some((c) => !c)) return [];
    return [{ cost: z.cost, regiuni: [...new Set(coduri)] }];
  });
}

const zile = (interval?: [number, number]) =>
  interval ? nod("QuantitativeValue", { minValue: interval[0], maxValue: interval[1], unitCode: "DAY" }) : undefined;

const livrare = (l: LivrareStructurata) =>
  nod("OfferShippingDetails", {
    shippingRate: nod("MonetaryAmount", { value: lei(l.cost), currency: "MDL" }),
    shippingDestination: nod("DefinedRegion", { addressCountry: "MD", addressRegion: l.regiuni }),
    deliveryTime:
      l.pregatireZile || l.drumZile
        ? nod("ShippingDeliveryTime", { handlingTime: zile(l.pregatireZile), transitTime: zile(l.drumZile) })
        : undefined,
  });

const retur = (r: ReturStructurat) =>
  nod("MerchantReturnPolicy", {
    applicableCountry: "MD",
    returnPolicyCategory: schema(r.zile === null ? "MerchantReturnNotPermitted" : "MerchantReturnFiniteReturnWindow"),
    merchantReturnDays: r.zile ?? undefined,
    returnFees: r.gratuit ? schema("FreeReturn") : undefined,
    returnMethod: r.metoda ? schema(r.metoda) : undefined,
    merchantReturnLink: r.cale ? absolut(r.cale) : undefined,
  });

export type ProdusStructurat = {
  slug: string;
  nume: string;
  descriere: string;
  imagini: { cheie: string }[];
  /** Bani. Prețul afișat pe pagină. */
  pret: number;
  inStoc: boolean;
  volumMl: number;
  unitati: number;
  /** Mărimea așa cum e scrisă pe pagină, de exemplu „12 × 0,5 L”. */
  marime: string;
  esteTest: boolean;
  /** Codul afișat pe pagină; Google îl cere la fiecare variantă. */
  sku: string;
  /** Brandul de pe etichetă; se trimite numai dacă pagina îl arată. */
  marca?: string;
  /** Numai când pagina le arată. */
  livrare?: LivrareStructurata[];
  retur?: ReturStructurat;
};

/** Aceeași apă în alte mărimi, cu linkuri vizibile. */
export type GrupProduse = { familie: string; variante: { slug: string; esteTest: boolean }[] };

/**
 * `Product` cu `Offer`, plus `ProductGroup` când pagina arată și alte mărimi.
 * Gol pentru un produs de test, fără preț sau fără fotografie (Google cere imaginea la un
 * produs de vânzare, iar fără ea îl raportează ca eroare).
 */
export function produs(p: ProdusStructurat, grup?: GrupProduse): Nod[] {
  if (p.esteTest || p.pret <= 0 || !p.imagini.length) return [];
  const url = absolut(`/produs/${p.slug}`);
  const alte = grup?.variante.filter((v) => !v.esteTest && v.slug !== p.slug) ?? [];
  const idGrup = alte.length ? faSlug(grup!.familie) : "";

  const oferta = nod("Offer", {
    url,
    price: lei(p.pret),
    priceCurrency: "MDL",
    availability: schema(p.inStoc ? "InStock" : "OutOfStock"),
    itemCondition: schema("NewCondition"),
    // prețul pe litru: cât cuprinde pachetul, raportat la un litru
    priceSpecification:
      p.volumMl > 0
        ? nod("UnitPriceSpecification", {
            price: lei(p.pret),
            priceCurrency: "MDL",
            referenceQuantity: {
              ...bucati(p.volumMl, p.unitati),
              valueReference: { "@type": "QuantitativeValue", value: 1, unitCode: "LTR" },
            },
          })
        : undefined,
    seller: organizatieScurta(),
    shippingDetails: p.livrare?.map(livrare),
    hasMerchantReturnPolicy: p.retur ? retur(p.retur) : undefined,
  });

  const produsul = nod("Product", {
    "@id": `${url}#produs`,
    url,
    name: p.nume,
    description: p.descriere,
    image: p.imagini.map((i) => absolut(urlFisier(i.cheie))),
    sku: p.sku,
    brand: p.marca ? nod("Brand", { name: p.marca }) : undefined,
    size: p.marime,
    offers: oferta,
    isVariantOf: idGrup ? { "@id": `${url}#grup` } : undefined,
    inProductGroupWithID: idGrup,
  });
  if (!idGrup) return [produsul];

  const grupul = nod("ProductGroup", {
    "@id": `${url}#grup`,
    name: grup!.familie,
    productGroupID: idGrup,
    variesBy: [schema("size")],
    // variantele de pe alte pagini se trimit numai prin adresă; datele lor, cu codul, sunt acolo
    hasVariant: alte.map((v) => ({ url: absolut(`/produs/${v.slug}`) })),
  });
  return [grupul, produsul];
}

export type ArticolStructurat = {
  slug: string;
  titlu: string;
  rezumat: string;
  imagine: { cheie: string } | null;
  /** ISO 8601. */
  publicatLa: string | null;
  actualizatLa: string;
  autor: { nume: string; esteTest: boolean };
  esteTest: boolean;
};

/** `null` pentru un articol de test. */
export function articolBlog(a: ArticolStructurat): Nod | null {
  if (a.esteTest) return null;
  const url = absolut(`/blog/${a.slug}`);
  return nod("BlogPosting", {
    "@id": `${url}#articol`,
    url,
    mainEntityOfPage: url,
    headline: a.titlu,
    description: a.rezumat,
    image: a.imagine ? [absolut(urlFisier(a.imagine.cheie))] : undefined,
    datePublished: a.publicatLa,
    dateModified: a.actualizatLa,
    author: a.autor.esteTest ? undefined : nod("Person", { name: a.autor.nume }),
    publisher: organizatieScurta(),
    inLanguage: site.limbi.implicita,
  });
}

/**
 * Textul din `<script type="application/ld+json">` sau `null` când nu e nimic de
 * spus. `<` se codifică, ca un nume scris în panou să nu poată închide scriptul.
 */
export function serializeaza(noduri: (Nod | null | undefined)[]): string | null {
  const pline = noduri.filter((n): n is Nod => Boolean(n));
  if (!pline.length) return null;
  return JSON.stringify({ "@context": "https://schema.org", "@graph": pline }).replace(/</g, "\\u003c");
}
