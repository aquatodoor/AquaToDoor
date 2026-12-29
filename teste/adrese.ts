/** Adresele folosite de testele de producție și de cele din `next dev`. */
import { randomUUID } from "node:crypto";
import { prefixeFaraLimba, rute, type DefinitieRuta, type IdRuta } from "../config/rute";
import { articole, categorii, categoriiBlog, oferte, produse } from "../lib/date/date-test";

/** O adresă reală pentru fiecare rută din registru; tipul obligă să fie toate. */
export const exemple: Record<IdRuta, string[]> = {
  acasa: ["/"],
  produse: ["/produse"],
  categorie: categorii.map((c) => `/produse/${c.slug}`),
  produs: produse.map((p) => `/produs/${p.slug}`),
  oferte: ["/oferte"],
  oferta: oferte.map((o) => `/oferte/${o.slug}`),
  companii: ["/pentru-companii"],
  livrare: ["/livrare-si-returnare"],
  contact: ["/contact"],
  despre: ["/despre-noi"],
  intrebari: ["/intrebari-frecvente"],
  blog: ["/blog"],
  articol: articole.map((a) => `/blog/${a.slug}`),
  categorieBlog: categoriiBlog.map((c) => `/blog/categorie/${c.slug}`),
  confidentialitate: ["/politica-de-confidentialitate"],
  termeni: ["/termeni-si-conditii"],
  cookies: ["/politica-cookies"],
  cos: ["/cos"],
  comanda: ["/comanda"],
  confirmare: ["/comanda/confirmare"],
  cautare: ["/cautare"],
  designSystem: ["/design-system"],
};

export const toate = (Object.keys(exemple) as IdRuta[]).flatMap((id) =>
  exemple[id].map((cale) => ({ cale, ruta: rute[id] as DefinitieRuta })),
);

/** Valoare nouă la fiecare rulare, ca cererea să fie într-adevăr prima. */
export const nou = () => `nu-exista-${randomUUID().slice(0, 8)}`;

export const inexistente = [
  `/${nou()}`,
  "/produs",
  `/produs/${nou()}`,
  `/produse/${nou()}`,
  `/produse/apa-9-litri/${nou()}`,
  `/oferte/${nou()}`,
  `/blog/${nou()}`,
  "/blog/categorie",
  `/blog/categorie/${nou()}`,
  // cu majuscule ar fi întâi redirecționat la litere mici
  "/produs/slug_gresit",
  "/produs/__gol__",
  // rusa: numai ce este tradus; datele de test nu au traducere
  "/ru/design-system",
  `/ru/${nou()}`,
  "/ru/produs/produs-de-test-9-litri",
  "/ru/produse/apa-9-litri",
  "/en/produse",
  "/sitemap.xml/cos",
  "/api",
  "/api/cos",
  "/api/produse/pachete",
  "/panou/cos",
  "/og/cos",
  "/media/cos",
  "/3d/cos",
  // un prefix nou fără limbă trebuie să aibă și ruta care închide adresele străine
  ...prefixeFaraLimba.map((prefix) => `/${prefix}/despre-noi`),
].filter((cale, i, lista) => lista.indexOf(cale) === i);
