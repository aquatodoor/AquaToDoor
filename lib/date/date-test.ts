/**
 * Datele cu care `npm run db:seed` umple baza locală. Tot ce are
 * `esteTest: true` este inventat pentru probe și oprește `npm run check:launch`.
 * Prețurile și stocurile sunt valori de probă, nu ale magazinului.
 *
 * Fișierul este citit și de scripturi și teste, deci nu importă nimic.
 */

/** Categoriile sunt structura reală a magazinului, nu date de test. */
export const categorii = [
  { slug: "sticle-mici", nume: "Apă în sticle mici", esteTest: false },
  { slug: "sticle-medii", nume: "Apă în sticle medii", esteTest: false },
  { slug: "bidoane", nume: "Apă în bidoane", esteTest: false },
  { slug: "pachete", nume: "Pachete de apă", esteTest: false },
  { slug: "dozatoare-hotfrost", nume: "Dozatoare și coolere HotFrost", esteTest: false },
  { slug: "pompe-si-accesorii", nume: "Pompe și accesorii", esteTest: false },
  { slug: "pahare", nume: "Pahare de unică folosință", esteTest: false },
];

export const produse = [
  {
    slug: "produs-de-test-9-litri",
    descriere: "Text de probă pentru bidonul de 9 litri. Produsul nu este de vânzare.",
    nume: "Produs de test, 9 litri",
    categorie: "bidoane",
    sku: "TEST-9L",
    volumMl: 9000,
    unitati: 1,
    pret: 5000,
    stoc: 40,
    imagine: "produs-bidon",
    alt: "Randare provizorie: bidon de apă de 9 litri",
    componente: [] as { slug: string; cantitate: number }[],
    esteTest: true,
  },
  {
    slug: "produs-de-test-sticla-mica",
    descriere: "Text de probă pentru baxul de sticle mici: douăsprezece sticle de o jumătate de litru. Nu este de vânzare.",
    nume: "Produs de test, sticlă mică",
    categorie: "sticle-mici",
    sku: "TEST-05L",
    volumMl: 500,
    unitati: 12,
    pret: 9000,
    stoc: 3,
    imagine: "produs-sticla-05",
    alt: "Randare provizorie: sticlă de apă de o jumătate de litru",
    componente: [],
    esteTest: true,
  },
  {
    slug: "produs-de-test-pachet",
    descriere: "Text de probă pentru pachetul cu două bidoane. Nu se poate comanda.",
    nume: "Produs de test, pachet",
    categorie: "pachete",
    sku: "TEST-PACHET",
    volumMl: 9000,
    unitati: 2,
    pret: 9500,
    stoc: 0,
    imagine: "produs-bidon-pahar",
    alt: "Randare provizorie: bidon de apă și pahar",
    componente: [{ slug: "produs-de-test-9-litri", cantitate: 2 }],
    esteTest: true,
  },
];

export const oferte = [
  {
    slug: "oferta-de-test",
    nume: "Ofertă de test",
    procent: 10,
    produse: ["produs-de-test-9-litri"],
    imagine: "oferta-birou",
    alt: "Randare provizorie: bidon de apă într-un birou",
    esteTest: true,
  },
];

export const banner = {
  pozitie: "acasa-principal",
  titlu: "Banner de test pentru oferta principală",
  text: "Se schimbă din panou, la Bannere.",
  buton: "Vezi oferta",
  catre: "/oferte/oferta-de-test",
  oferta: "oferta-de-test",
  imagine: "banner-bidon",
  alt: "Randare provizorie: bidon de 9 litri și un pahar cu apă pe o stâncă, lângă un lac de munte",
  esteTest: true,
};

export const zona = { nume: "Zonă de test", localitati: ["Localitate de test"], cost: 3000, termen: "1-3 zile lucrătoare", esteTest: true };

export const categoriiBlog = [{ slug: "categorie-de-test", nume: "Categorie de test", esteTest: true }];

export const articole = [{ slug: "articol-de-test", titlu: "Articol de test", categorie: "categorie-de-test", esteTest: true }];

export const autor = { slug: "autor-de-test", nume: "Autor de test", esteTest: true };

/** Un cont pentru fiecare rol. Sunt refuzate când MEDIU="productie". */
export const conturi = [
  { email: "admin@example.test", nume: "Administrator de test", rol: "ADMINISTRATOR" },
  { email: "editor@example.test", nume: "Editor de test", rol: "EDITOR" },
  { email: "operator@example.test", nume: "Operator de test", rol: "OPERATOR" },
] as const;
