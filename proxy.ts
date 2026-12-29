import { NextResponse, type NextRequest } from "next/server";
import {
  fisiereFaraLimba,
  prefixeFaraLimba,
  rute,
  ruteCuImagine,
  sectiuniPanou,
  tiparSlug,
  tipuriImagine,
} from "@/config/rute";
import { site } from "@/config/site";
import { caleCurata, caleInterna, cheieCale } from "@/lib/cai";
import { localizeaza } from "@/lib/seo/limbi";
import { COOKIE_SESIUNE } from "@/lib/auth/constante";

/**
 * Adresa canonică și rutarea pe limbi (docs/arhitectura.md, secțiunile 3.2-3.4).
 *
 * Domeniul, `www`, `https`, majusculele, slash-ul final, `/ro` și adresele vechi
 * se rezolvă împreună, într-un singur redirect 308.
 *
 * Toate paginile stau în app/[limba]. Româna nu are prefix în URL, deci adresa
 * se rescrie intern în /ro/...; o limbă inactivă (/ru) ajunge astfel la 404.
 */
const { implicita } = site.limbi;
const active: readonly string[] = site.limbi.active;

/** Prefixele rutelor cu slug, de exemplu "/produs/" pentru "/produs/[slug]". */
const prefixeCuSlug = Object.values(rute)
  .filter(({ cale }) => cale.endsWith("]"))
  .map(({ cale }) => cale.slice(0, cale.indexOf("[")))
  // cel mai lung întâi, ca "/blog/categorie/" să câștige în fața lui "/blog/"
  .sort((a, b) => b.length - a.length);

/** Adresă care nu există în app/, deci primește 404 din global-not-found. */
const CALE_INEXISTENTA = `/${implicita}/_/negasit`;

/** Imaginile rutelor fixe există pe disc; ale paginilor din date se cer după slug. */
const imaginiFixe = new Set(ruteCuImagine.map((id) => `/og/pagina/${id}`));

function esteImagine(cale: string) {
  if (imaginiFixe.has(cale)) return true;
  const [, , tip = "", slug = "", ...rest] = cale.split("/");
  return (tipuriImagine as readonly string[]).includes(tip) && tiparSlug.test(slug) && !rest.length;
}

function areSlugInvalid(cale: string) {
  const prefix = prefixeCuSlug.find((p) => cale.startsWith(p) && cale.length > p.length);
  if (!prefix) return false;
  const slug = cale.slice(prefix.length);
  // /blog/categorie este un prefix, nu un slug de articol
  return !slug.includes("/") && !tiparSlug.test(slug);
}

const caiFixe = new Set<string>(
  Object.values(rute)
    .map(({ cale }) => cale)
    .filter((cale) => !cale.endsWith("]")),
);

/**
 * Adresa poate fi a unei pagini: o rută fixă sau un slug valid. Restul (și
 * adresele vechi de alt fel, cu diacritice sau cu extensie) se caută în tabela
 * de redirecturi înainte de 404.
 */
function esteInRegistru(cale: string) {
  if (caiFixe.has(cale)) return true;
  const prefix = prefixeCuSlug.find((p) => cale.startsWith(p));
  return Boolean(prefix) && tiparSlug.test(cale.slice(prefix!.length));
}

/** Gazdele care trimit spre domeniul principal. Altele (localhost, IP) rămân cum sunt. */
const gazdeProprii = new Set(
  [site.domeniu.principal, ...site.domeniu.secundare].flatMap((domeniu) => [domeniu, `www.${domeniu}`]),
);

/** `https://apapotabila.md` când cererea a venit pe alt domeniu, pe `www` sau pe `http`. */
function origineCorecta(request: NextRequest) {
  const gazda = (request.headers.get("host") ?? "").toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  if (!gazdeProprii.has(gazda)) return null;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  return gazda !== site.domeniu.principal || protocol === "http" ? `https://${site.domeniu.principal}` : null;
}

/** Adresele cu slug văzute de curând: pentru ele nu se mai întreabă baza de date. */
const vazute = new Map<string, number>();
const TINUTE_MS = 60_000;

/**
 * Tabela de redirecturi și existența paginii, prin ruta internă. Dacă nu
 * răspunde, se merge mai departe și hotărăște pagina.
 */
async function intreaba(cale: string, baza: URL, pagina = false, limba: string = implicita) {
  try {
    const intern = new URL(`/api/redirect?cale=${encodeURIComponent(cale)}${pagina ? `&pagina&limba=${limba}` : ""}`, baza);
    // în spatele unui proxy cu TLS adresa locală vine cu `https`, pe care serverul nu îl vorbește
    if (["localhost", "127.0.0.1", "0.0.0.0", "[::1]", "[::]"].includes(intern.hostname)) intern.protocol = "http:";
    const raspuns = await fetch(intern, {
      signal: AbortSignal.timeout(1000),
    });
    if (!raspuns.ok) return null;
    const { catre, exista } = (await raspuns.json()) as { catre: string | null; exista?: boolean };
    return { catre: catre ? caleInterna(catre) : null, exista };
  } catch {
    return null;
  }
}

/**
 * Panoul: o secțiune inventată primește 404, iar fără cookie de sesiune se merge
 * direct la intrare. Verificarea reală se face pe server, lângă date.
 */
function panou(request: NextRequest, segmente: string[]) {
  const [sectiune = ""] = segmente;
  const url = request.nextUrl.clone();
  if (sectiune && !sectiuniPanou.includes(sectiune)) {
    // trei segmente nu se potrivesc cu nicio pagină, numai cu catch-all-ul 404
    url.pathname = "/panou/_/_/_";
    return NextResponse.rewrite(url);
  }
  if (sectiune !== "intrare" && !COOKIE_SESIUNE.some((nume) => request.cookies.has(nume))) {
    url.pathname = "/panou/intrare";
    url.search = "";
    return NextResponse.redirect(url, 307);
  }
  return NextResponse.next();
}

/** Redirect permanent spre aceeași aplicație sau spre domeniul principal. */
function muta(request: NextRequest, cale: string, origine: string | null) {
  const tinta = new URL(cale, origine ?? request.nextUrl);
  tinta.search = request.nextUrl.search;
  return NextResponse.redirect(tinta, 308);
}

async function ruteaza(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const origine = origineCorecta(request);
  const primulCerut = pathname.split("/")[1]?.toLowerCase() ?? "";

  // rutele de sistem își păstrează calea (chei și jetoane cu majuscule)
  const curata = primulCerut === "api" || primulCerut === ".well-known" ? pathname : caleCurata(pathname, implicita);
  const trebuieMutata = Boolean(origine) || curata !== pathname;
  const [, primul = "", ...restul] = curata.split("/");

  if (primul === "panou" || prefixeFaraLimba.includes(primul) || primul === ".well-known" || fisiereFaraLimba.includes(curata)) {
    if (trebuieMutata) return muta(request, curata, origine);
    // o imagine inventată merge la ruta care răspunde 404 fără să scrie în cache
    if (primul === "og" && !esteImagine(curata)) {
      const url = request.nextUrl.clone();
      url.pathname = "/og";
      return NextResponse.rewrite(url);
    }
    return primul === "panou" ? panou(request, restul.filter(Boolean)) : NextResponse.next();
  }

  const areLimba = active.includes(primul);
  const faraLimba = areLimba ? `/${restul.join("/")}` : curata;
  const limba = areLimba ? primul : implicita;
  // aceeași adresă poate exista în română și lipsi în rusă
  const cheie = areLimba ? `/${limba}${faraLimba}` : faraLimba;

  // _rsc este parametrul intern al navigării Next.js, nu al vizitatorului
  const areParametri = [...request.nextUrl.searchParams.keys()].some((k) => k !== "_rsc");
  const inRegistru = esteInRegistru(faraLimba);
  // o pagină care nu există primește 404 întreg din Proxy: `notFound()` din pagină
  // trimite un document gol, desenat abia de JavaScript. Se verifică orice cerere,
  // și cele ale aplicației din browser: ajunsă la pagină, fiecare adresă inventată
  // ar scrie pe disc (.next/server/route-cache), iar antetele le alege oricine.
  const deVerificat = inRegistru && !caiFixe.has(faraLimba) && (vazute.get(cheie) ?? 0) < Date.now();
  let inexistenta = false;
  // o pagină statică ar pierde parametrii, iar în afara registrului nu e nicio pagină
  if (trebuieMutata || areParametri || !inRegistru || deVerificat) {
    const raspuns = await intreaba(cheieCale(faraLimba), request.nextUrl, deVerificat, limba);
    if (deVerificat && raspuns?.exista) vazute.set(cheie, Date.now() + TINUTE_MS);
    inexistenta = raspuns?.exista === false;
    // o pagină care există câștigă în fața tabelei numai când cererea e curată
    const destinatie = trebuieMutata || areParametri || !inRegistru || inexistenta ? raspuns?.catre : null;
    if (destinatie) {
      const tinta = new URL(localizeaza(destinatie, limba), origine ?? request.nextUrl);
      if (!tinta.search) tinta.search = request.nextUrl.search;
      // fără no-cache, o adresă schimbată și apoi readusă ar da buclă în browser
      return NextResponse.redirect(tinta, { status: 308, headers: { "cache-control": "no-cache" } });
    }
  }

  if (trebuieMutata) return muta(request, curata, origine);

  const url = request.nextUrl.clone();
  // pagina de componente este internă și nu e tradusă
  if (inexistenta || areSlugInvalid(faraLimba) || (areLimba && faraLimba === rute.designSystem.cale)) {
    url.pathname = CALE_INEXISTENTA;
    return NextResponse.rewrite(url);
  }

  if (areLimba) return NextResponse.next();

  url.pathname = `/${implicita}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export async function proxy(request: NextRequest) {
  const raspuns = await ruteaza(request);
  // mediile locale și de test nu ajung în rezultatele căutării
  if (process.env.MEDIU !== "productie") raspuns.headers.set("x-robots-tag", "noindex, nofollow");
  return raspuns;
}

export const config = {
  // încărcarea de fișiere este exclusă: Proxy ar tăia corpul cererii la 10 MB
  matcher: ["/((?!_next/|__nextjs|api/panou/incarca).*)"],
};
