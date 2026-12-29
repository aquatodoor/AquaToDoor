/**
 * Generatorii de date structurate (Task 09): ce se publică și ce nu. Cum arată
 * în pagini se verifică în seo.spec.ts.
 */
import { expect, test } from "@playwright/test";
import { DE_COMPLETAT, site } from "../config/site";
import {
  afacereLocala,
  articolBlog,
  firimituri,
  organizatie,
  paginaColectie,
  produs,
  serializeaza,
  siteWeb,
  type ProdusStructurat,
} from "../lib/seo/date-structurate";

const RADACINA = "https://apapotabila.md";

const exemplu: ProdusStructurat = {
  slug: "apa-9-l",
  nume: "Apă 9 L",
  descriere: "Bidon.",
  imagini: [{ cheie: "produse/a.webp" }],
  pret: 4550,
  inStoc: true,
  volumMl: 9000,
  unitati: 1,
  marime: "9 L",
  esteTest: false,
  sku: "APA-9",
};

/** Firma cu date de probă, ca să se vadă forma completă. */
const completa = {
  ...site,
  brand: { nume: "Brand de probă" },
  contact: { telefon: "+373 00 000 000", email: "contact@exemplu.test", program: "", adresaPunctLucru: "Strada de probă 1", coordonate: "47.0100, 28.8600" },
  retele: { ...site.retele, facebook: "https://exemplu.test/pagina", instagram: "" },
  juridic: { denumire: "Firma de probă SRL", idno: "0000000000000", adresa: "Strada de probă 2", codTva: "" },
};

test("datele necompletate ale firmei nu se publică", () => {
  const gol = serializeaza([organizatie(site, { cuDateleFirmei: true }), siteWeb(), afacereLocala()])!;
  expect(gol).not.toContain(DE_COMPLETAT);
  // cât timp config/site.ts nu are date reale
  if (site.contact.adresaPunctLucru === DE_COMPLETAT) {
    expect(afacereLocala()).toBeNull();
    for (const camp of ["telephone", "address", "legalName", "taxID", "sameAs"]) {
      expect(organizatie()).not.toHaveProperty(camp);
    }
  }
  expect(organizatie()).toMatchObject({ name: "AquaToDoor", logo: `${RADACINA}/sigla.png` });
  // fără nume de brand rămâne domeniul, fără siglă
  const faraBrand = organizatie({ ...site, brand: { nume: DE_COMPLETAT } });
  expect(faraBrand.name).toBe("apapotabila.md");
  expect(faraBrand).not.toHaveProperty("logo");

  // cât timp nicio pagină nu le arată, datele completate rămân în afara paginilor
  expect(Object.keys(organizatie(completa)).sort()).toEqual(["@id", "@type", "logo", "name", "url"]);
  const toata = organizatie(completa, { cuDateleFirmei: true });
  expect(toata).toMatchObject({
    "@type": "OnlineStore",
    name: "Brand de probă",
    url: RADACINA,
    legalName: "Firma de probă SRL",
    taxID: "0000000000000",
    address: { streetAddress: "Strada de probă 2", addressCountry: "MD" },
    telephone: "+373 00 000 000",
    sameAs: ["https://exemplu.test/pagina"],
  });
  // codul TVA lăsat gol nu apare
  expect(toata).not.toHaveProperty("vatID");
  expect(afacereLocala(completa)).toMatchObject({
    "@type": "Store",
    address: { streetAddress: "Strada de probă 1" },
    geo: { latitude: 47.01, longitude: 28.86 },
  });
  expect(afacereLocala({ ...completa, contact: { ...completa.contact, adresaPunctLucru: "" } })).toBeNull();
});

test("produsul: preț, disponibilitate și preț pe litru; livrare și retur numai dacă sunt date", () => {
  const [p, ...rest] = produs(exemplu);
  expect(rest).toEqual([]);
  expect(p).toMatchObject({
    "@type": "Product",
    url: `${RADACINA}/produs/apa-9-l`,
    image: [`${RADACINA}/media/produse/a.webp`],
    size: "9 L",
    offers: {
      "@type": "Offer",
      price: "45.50",
      priceCurrency: "MDL",
      availability: "https://schema.org/InStock",
      priceSpecification: { price: "45.50", referenceQuantity: { value: 9, unitCode: "LTR", valueReference: { value: 1 } } },
    },
  });
  const text = JSON.stringify(p);
  expect(p.sku).toBe("APA-9");
  for (const camp of ["shippingDetails", "hasMerchantReturnPolicy", "aggregateRating", "review", "brand"]) {
    expect(text).not.toContain(`"${camp}"`);
  }

  expect(produs({ ...exemplu, marca: "AquaToDoor" })[0].brand).toEqual({ "@type": "Brand", name: "AquaToDoor" });

  const [complet] = produs({
    ...exemplu,
    inStoc: false,
    unitati: 12,
    volumMl: 500,
    livrare: [{ cost: 3000, regiuni: ["MD-CU"], drumZile: [1, 2] }],
    retur: { zile: 14, cale: "/livrare-si-returnare", gratuit: true },
  });
  expect(complet.offers).toMatchObject({
    availability: "https://schema.org/OutOfStock",
    priceSpecification: { referenceQuantity: { value: 6 } },
    shippingDetails: [
      {
        "@type": "OfferShippingDetails",
        shippingRate: { value: "30.00", currency: "MDL" },
        shippingDestination: { addressCountry: "MD", addressRegion: ["MD-CU"] },
        deliveryTime: { transitTime: { minValue: 1, maxValue: 2, unitCode: "DAY" } },
      },
    ],
    hasMerchantReturnPolicy: {
      applicableCountry: "MD",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 14,
      returnFees: "https://schema.org/FreeReturn",
    },
  });
  const [faraRetur] = produs({ ...exemplu, retur: { zile: null } });
  expect(faraRetur.offers).toMatchObject({
    hasMerchantReturnPolicy: { returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted" },
  });
});

test("alte mărimi dau ProductGroup; datele de test nu se publică", () => {
  const grup = {
    familie: "Apă de izvor",
    variante: [
      { slug: "apa-0-5-l", esteTest: false },
      { slug: "proba", esteTest: true },
    ],
  };
  const [g, p] = produs(exemplu, grup);
  expect(g).toMatchObject({
    "@type": "ProductGroup",
    name: "Apă de izvor",
    productGroupID: "apa-de-izvor",
    variesBy: ["https://schema.org/size"],
    hasVariant: [{ url: `${RADACINA}/produs/apa-0-5-l` }],
  });
  expect(p).toMatchObject({ isVariantOf: { "@id": g["@id"] }, inProductGroupWithID: "apa-de-izvor" });
  // fără altă mărime reală nu e un grup
  expect(produs(exemplu, { ...grup, variante: [grup.variante[1]] })).toHaveLength(1);
  expect(produs({ ...exemplu, esteTest: true }, grup)).toEqual([]);
  expect(produs({ ...exemplu, imagini: [] }, grup)).toEqual([]);

  const colectie = paginaColectie({
    cale: "/produse",
    titlu: "Toate produsele",
    elemente: [
      { nume: "Probă", cale: "/produs/proba", esteTest: true },
      { nume: "Apă 9 L", cale: "/produs/apa-9-l" },
    ],
  });
  expect(colectie).toMatchObject({
    "@type": "CollectionPage",
    mainEntity: { numberOfItems: 1, itemListElement: [{ position: 1, url: `${RADACINA}/produs/apa-9-l` }] },
  });
  expect(paginaColectie({ cale: "/oferte", titlu: "Oferte", elemente: [] })).not.toHaveProperty("mainEntity");
});

test("articolul și firimiturile", () => {
  const articol = {
    slug: "a",
    titlu: "Titlu",
    rezumat: "Rezumat.",
    imagine: null,
    publicatLa: "2026-12-01T08:00:00.000Z",
    actualizatLa: "2026-12-02T08:00:00.000Z",
    autor: { nume: "Autor de probă", esteTest: false },
    esteTest: false,
  };
  expect(articolBlog(articol)).toMatchObject({
    "@type": "BlogPosting",
    headline: "Titlu",
    datePublished: articol.publicatLa,
    author: { "@type": "Person", name: "Autor de probă" },
  });
  expect(articolBlog({ ...articol, esteTest: true })).toBeNull();
  expect(articolBlog({ ...articol, autor: { nume: "x", esteTest: true } })).not.toHaveProperty("author");

  const lista = firimituri([{ nume: "Acasă", href: "/" }, { nume: "Produse", href: "/produse" }, { nume: "Apă" }])!;
  expect(lista.itemListElement).toEqual([
    { "@type": "ListItem", position: 1, name: "Acasă", item: RADACINA },
    { "@type": "ListItem", position: 2, name: "Produse", item: `${RADACINA}/produse` },
    { "@type": "ListItem", position: 3, name: "Apă" },
  ]);
  expect(firimituri([{ nume: "Acasă" }])).toBeNull();
});

test("un text din panou nu poate închide scriptul", () => {
  const json = serializeaza([...produs({ ...exemplu, nume: "</script><script>alert(1)</script>" })])!;
  expect(json).not.toContain("<");
  expect(JSON.parse(json)["@graph"][0].name).toBe("</script><script>alert(1)</script>");
  expect(serializeaza([null, undefined])).toBeNull();
});
