/**
 * Registrul rutelor publice: o singură descriere pentru proxy, metadata, sitemap,
 * robots și testele de rute. Harta este în docs/arhitectura.md, secțiunea 3.1.
 *
 * `randare`: S = static, P = parțial static, D = la cerere.
 * Fișierul este citit și de teste, deci nu importă nimic.
 */
export type DefinitieRuta = {
  cale: string;
  randare: "S" | "P" | "D";
  indexare: boolean;
  /** Pentru rute neindexabile: robotul poate urma linkurile din pagină. */
  urmarire?: boolean;
  sitemap: boolean;
};

export const rute = {
  acasa: { cale: "/", randare: "S", indexare: true, sitemap: true },
  produse: { cale: "/produse", randare: "S", indexare: true, sitemap: true },
  categorie: { cale: "/produse/[categorie]", randare: "S", indexare: true, sitemap: true },
  produs: { cale: "/produs/[slug]", randare: "S", indexare: true, sitemap: true },
  oferte: { cale: "/oferte", randare: "S", indexare: true, sitemap: true },
  oferta: { cale: "/oferte/[slug]", randare: "S", indexare: true, sitemap: true },
  companii: { cale: "/pentru-companii", randare: "S", indexare: true, sitemap: true },
  livrare: { cale: "/livrare-si-returnare", randare: "S", indexare: true, sitemap: true },
  contact: { cale: "/contact", randare: "S", indexare: true, sitemap: true },
  despre: { cale: "/despre-noi", randare: "S", indexare: true, sitemap: true },
  intrebari: { cale: "/intrebari-frecvente", randare: "S", indexare: true, sitemap: true },
  blog: { cale: "/blog", randare: "S", indexare: true, sitemap: true },
  articol: { cale: "/blog/[slug]", randare: "S", indexare: true, sitemap: true },
  categorieBlog: { cale: "/blog/categorie/[slug]", randare: "S", indexare: true, sitemap: true },
  confidentialitate: { cale: "/politica-de-confidentialitate", randare: "S", indexare: true, sitemap: true },
  termeni: { cale: "/termeni-si-conditii", randare: "S", indexare: true, sitemap: true },
  cookies: { cale: "/politica-cookies", randare: "S", indexare: true, sitemap: true },
  cos: { cale: "/cos", randare: "S", indexare: false, sitemap: false },
  comanda: { cale: "/comanda", randare: "S", indexare: false, sitemap: false },
  confirmare: { cale: "/comanda/confirmare", randare: "P", indexare: false, sitemap: false },
  cautare: { cale: "/cautare", randare: "P", indexare: false, urmarire: true, sitemap: false },
  designSystem: { cale: "/design-system", randare: "S", indexare: false, sitemap: false },
} as const satisfies Record<string, DefinitieRuta>;

export type IdRuta = keyof typeof rute;

/**
 * Rutele indexabile cu titlu fix: au imagine Open Graph proprie, la
 * /og/pagina/<id>. Proxy nu lasă alte adrese să ajungă la ruta imaginilor.
 */
export const ruteCuImagine = (Object.keys(rute) as IdRuta[]).filter(
  (id) => rute[id].indexare && !rute[id].cale.includes("["),
);

/** Imaginile paginilor din date, la /og/<tip>/<slug>. `tema` = categorie de blog. */
export const tipuriImagine = ["produs", "categorie", "oferta", "articol", "tema"] as const;
export type TipImagine = (typeof tipuriImagine)[number];

/** Un slug valid. Orice altceva primește 404 din Proxy, fără să ajungă în cache. */
export const tiparSlug = /^[a-z0-9-]{1,80}$/;

/**
 * Primul segment al adreselor care nu au limbă. Fiecare prefix are o rută
 * catch-all care răspunde 404; altfel o adresă străină de sub el ar ajunge în
 * app/[limba] (`/api/cos` s-ar potrivi cu coșul).
 *
 * Se adaugă numai odată cu ruta sau dosarul din public/ (de exemplu media, 3d).
 */
export const prefixeFaraLimba = ["panou", "api", "og", "media"];

/**
 * Fișierele existente servite din rădăcină. Un fișier nou (sitemap.xml,
 * robots.txt, apple-icon) se adaugă odată cu el, altfel Proxy îl rescrie spre
 * /ro și dă 404.
 */
export const fisiereFaraLimba = [
  "/icon",
  "/apple-icon",
  "/favicon.ico",
  "/pictograma-192.png",
  "/pictograma-maskable.png",
  "/sigla.svg",
  "/sigla.png",
  "/manifest.webmanifest",
  "/sitemap.xml",
  "/robots.txt",
  "/blog/rss.xml",
];

/** Secțiunile panoului cu formular generat din lib/panou/entitati.ts. */
export const sectiuniGenerice = [
  "produse",
  "categorii",
  "oferte",
  "bannere",
  "zone",
  "companii",
  "clienti",
  "articole",
  "categorii-articole",
  "autori",
  "pagini",
  "redirecturi",
  "cereri-oferta",
  "mesaje",
  "retururi",
] as const;

/** Tot ce există imediat sub /panou. Proxy trimite restul la 404. */
export const sectiuniPanou: readonly string[] = ["intrare", "cont", "comenzi", "raport", "utilizatori", "setari", "jurnal", ...sectiuniGenerice];
