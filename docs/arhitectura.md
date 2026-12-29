# Arhitectura magazinului

Stabilită în Task 01, la 27 decembrie 2026, pentru Next.js 16.5.3. Task-urile următoare o respectă; o abatere se notează aici, cu motivul.

Ghidurile citate sunt relative la `node_modules/next/dist/docs/app/`. Afirmațiile marcate **[probat]** au fost verificate într-un proiect temporar, în afara repo-ului, cu `next build` + `next start` (Next.js 16.5.3, Node 24) sau cu Prisma 6.19.3 și MongoDB local. Cele marcate **[neverificat]** se verifică în task-ul indicat.

## 1. Deciziile pe scurt

| # | Decizie | Varianta aleasă | Motivul | Detalii |
|---|---|---|---|---|
| D1 | Cod 404 real | `ensureStatic = "navigation"` pe toate rutele publice cu slug, `global-not-found` pentru rute inexistente | singura variantă fără interogări în Proxy care dă 404 de la prima cerere **[probat]** | 3.3 |
| D2 | Limbi | un singur arbore `app/[limba]`, româna rescrisă intern din Proxy | URL-uri românești fără prefix, rusa se adaugă fără mutări de fișiere | 3.2 |
| D3 | Domenii și redirecturi | totul într-un singur `proxy.ts`, un singur salt, cod 308 | regulile din `next.config` se aplică pe rând și pot produce lanțuri | 3.4 |
| D4 | Date publice | `use cache` + etichete, invalidate la salvare | pagini statice, modificări vizibile imediat | 5 |
| D5 | Filtre și sortare | în browser, peste lista completă din HTML | paginile rămân statice, filtrele nu creează pagini noi | 3.5 |
| D6 | Coș | în browser (`localStorage`), prețul calculat pe server | nicio pagină publică nu devine dinamică din cauza coșului | 3.6 |
| D7 | 3D | randare statică în HTML, scena încărcată ulterior; `createRoot` în loc de `<Canvas>` | economisește circa 50 KB gzip din plafonul de 300 KB, măsurat | 7 |
| D8 | Culori | culorile de bază într-un fișier și o singură listă de nuanțe, cu două ieșiri: CSS și hex | emailurile și imaginile OG nu pot folosi variabile CSS | 8 |
| D9 | Autentificare | Better Auth 1.7.x peste Prisma | acceptă oficial Next 16, React 19 și Prisma 6; evită autentificarea scrisă de la zero | 6 |
| D10 | Imagini din panou | Cloudflare R2; local, un dosar pe disc | 10 GB gratuit, trafic gratuit, separat de server | 9 |
| D11 | Hosting | server Hetzner cu `next start` + MongoDB Atlas Flex | aceeași execuție ca în probe, cost fix, cache pe disc | 10 |
| D12 | Slugurile în rusă | aceleași ca în română | `hreflang` simplu, un singur redirect la schimbare | 3.2 |
| D13 | Email | Resend, în spatele unei interfețe | gratuit la volum mic; se poate înlocui | 10 |

## 2. Structura de foldere

```
app/
  [limba]/                      layout rădăcină al magazinului: <html lang>, fonturi, temă
    layout.tsx                  generateStaticParams = limbile active
    not-found.tsx               404 pentru slug inexistent
    (magazin)/                  antet, subsol, coș
      page.tsx                  /
      produse/page.tsx          /produse
      produse/[categorie]/page.tsx
      produs/[slug]/page.tsx
      oferte/page.tsx
      oferte/[slug]/page.tsx
      blog/page.tsx
      blog/[slug]/page.tsx
      blog/categorie/[slug]/page.tsx
      pentru-companii/ livrare-si-returnare/ contact/
      despre-noi/ intrebari-frecvente/ cautare/
      politica-de-confidentialitate/ termeni-si-conditii/ politica-cookies/
    (cumparare)/                antet redus, fără 3D
      cos/ comanda/ comanda/confirmare/
    design-system/page.tsx
  (panou)/
    layout.tsx                  al doilea layout rădăcină, fără cod comun cu magazinul
    panou/...
  api/                          auth, căutare redirect, invalidare, sarcini programate, încărcare
  og/[tip]/[slug]/route.tsx     imaginile Open Graph
  media/[...cale]/route.ts      imaginile locale, doar în dezvoltare
  global-not-found.tsx
  sitemap.ts  robots.ts  manifest.ts  icon.tsx
proxy.ts
config/
  site.ts                       brand, domenii, contacte, date juridice, limbi active
  theme.ts                      culorile de bază, fiecare cu un rol
  nuante.ts                     rețetele nuanțelor derivate
  perechi.ts                    perechile text/fundal permise, pentru contrast
  rute.ts                       registrul rutelor: cale, indexare, sitemap
componente/
  ui/  magazin/  grafica/       (Task 04, 10+, 05)
  3d/                           (Task 06) vezi 7
lib/
  date/                         singurul loc care importă Prisma
    client.ts  cache.ts  produse.ts  oferte.ts  comenzi.ts ...
  preturi/                      funcții pure: reduceri, total, preț pe litru
  seo/                          metadata, JSON-LD, URL-uri canonice
  auth/  email/  stocare/  plati/  notificari/
  culoare.ts                    amestec OKLab, echivalentul color-mix()
  mediu.ts                      validarea variabilelor de mediu
dictionare/ro.ts  ru.ts
prisma/schema.prisma
scripts/                        verificări, bază locală, date de test, randări 3D
teste/
```

Reguli:
- `lib/date` începe cu `import "server-only"` și returnează obiecte simple, numai cu câmpurile necesare paginii. Este modelul „Data Access Layer” din `guides/data-security.md`. O regulă ESLint interzice importul `@prisma/client` în altă parte.
- De la Task 07, `lib/date` citește din MongoDB prin Prisma. `lib/date/tranzactii.ts` nu importă nimic de la server, ca testele să îl ruleze direct pe baza de test; `date-test.ts` descrie datele cu care se umple o bază locală.
- Cele două layout-uri rădăcină separă complet panoul de magazin. De aceea este nevoie de `global-not-found.tsx` (`api-reference/file-conventions/not-found.md`), activat prin `experimental.globalNotFound`.

## 3. Rute

### 3.1 Harta URL-urilor

Tipuri de randare:
- **S**: complet static. Generat la build sau la prima cerere, regenerat la salvarea din panou.
- **P**: parțial static. Cadrul e static, partea personală vine la cerere, în `<Suspense>`.
- **D**: la cerere.

| URL | Randare | Etichete de cache | Indexare | Canonical | În sitemap |
|---|---|---|---|---|---|
| `/` | S | produse, categorii, oferte, bannere, articole, setari | da | `/` | da |
| `/produse` | S | produse, categorii, oferte | da | `/produse`, și cu parametri | da |
| `/produse/apa-9-litri`, `/produse/sticle-mici`, `/produse/pachete` | S | produse, categorii, oferte | da | calea curată, și cu parametri | da |
| `/produs/[slug]` | S | produs:slug, produse, oferte, zone | da | propriu | da |
| `/oferte` | S | oferte, produse | da | propriu | da |
| `/oferte/[slug]` | S | oferta:slug, oferte, produse | da, și expirată dacă revine | propriu | doar activă sau recurentă |
| `/pentru-companii` | S | pagini, setari | da | propriu | da |
| `/livrare-si-returnare` | S | pagini, zone | da | propriu | da |
| `/contact` | S | pagini | da | propriu | da |
| `/despre-noi` | S | pagini | da | propriu | da |
| `/intrebari-frecvente` | S | pagini | da | propriu | da |
| `/blog` | S | articole | da | propriu | da |
| `/blog/[slug]` | S | articol:slug, articole, produse | da | propriu | doar publicat |
| `/blog/categorie/[slug]` | S | articole | da, dacă are articole | propriu | doar cu articole |
| `/politica-de-confidentialitate`, `/termeni-si-conditii`, `/politica-cookies` | S | pagini | da | propriu | da |
| `/cos` | S, conținut în browser | | nu | fără | nu |
| `/comanda` | S, formular în browser | zone, setari | nu | fără | nu |
| `/comanda/confirmare` | P | | nu | fără | nu |

Rute suplimentare, necesare altor task-uri:

| URL | Randare | Indexare | Folosită la |
|---|---|---|---|
| `/cautare?q=` | P | nu (`noindex, follow`) | Task 08, căutarea din 404 |
| `/design-system` | S | nu | Task 04 |
| `/panou/...` | D | nu | Task 07 |
| `/blog/rss.xml` | S | nu se aplică | Task 21 |
| `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, `/og/...` | S sau la cerere, cu cache | nu se aplică | Task 08 |
| `/ru/...` | ca perechea română | numai pagini traduse | Task 25 |

Registrul din `config/rute.ts` conține aceste reguli o singură dată. Îl citesc `proxy.ts`, `sitemap.ts`, `robots.ts`, funcția de metadata și scriptul care verifică rutele.

**Indexarea paginilor de cumpărare.** Task 08 cere blocarea lor în `robots.txt`. Un robot blocat nu mai poate citi `noindex`, deci Google poate lista rar adresa goală, fără conținut, dacă găsește linkuri spre ea. Aplicăm blocarea cerută și păstrăm `noindex` ca a doua protecție. Dacă Search Console arată adrese „indexate, deși blocate”, scoatem blocarea și rămâne `noindex`.

### 3.2 Româna fără prefix și rusa la `/ru`

Ghiduri: `guides/internationalization.md`, `api-reference/functions/next-root-params.md`.

- Toate paginile stau în `app/[limba]`. Proxy rescrie intern `/produse` în `/ro/produse`. Vizitatorul și Google văd doar `/produse` **[probat]**.
- `/ro/...` tastat direct se redirecționează la varianta fără prefix, ca să nu existe două adrese **[probat]**.
- Task 02 a implementat rescrierea, redirectul de la `/ro`, 404 pentru limbile inactive și slugurile invalide. Adresele de panou, API, imagini OG și fișiere care nu au limbă sunt listate în `config/rute.ts`, numai cele care există. O adresă `/og/...` care nu e a unei imagini existente este trimisă de Proxy la catch-all-ul `/og`, altfel fiecare 404 inventat ar rămâne în cache pe disc (Task 03). Cine adaugă `media`, un dosar în `public/` (de exemplu `3d`) sau `sitemap.xml`, `robots.txt` îl trece în listă; pentru un prefix de rute adaugă și catch-all-ul. `teste/config.spec.ts` și `teste/dev.spec.ts` pică dacă lipsește ceva. Din 3.4, Task 07 a adăugat căutarea în tabela de redirecturi (cereri cu parametri și adrese în afara registrului), ca redirecturile făcute în panou să funcționeze. Domeniul, majusculele și slash-ul final rămân pentru Task 08.
- Limbile active stau în `config/site.ts`; din Task 25 sunt `ro` și `ru`. Datele din bază trec prin `lib/date/traducere.ts`: fără traducere publicată și completă, rândul lipsește din listele rusești, iar pagina lui dă 404.
- Funcțiile din `lib/date` primesc limba ca argument (implicit `ro`). Paginile și componentele de server le importă din `lib/date/in-limba.ts`, care o ia din adresă; rutele și acțiunile nu pot importa `next/root-params`.
- Linkurile se scriu cu adresa românească și se pun prin `componente/magazin/Legatura.tsx` (în locul `next/link`), care adaugă `/ru`.
- Limba se citește cu `limba()` din `next/root-params`, inclusiv în funcții cu `use cache`. Nu merge în componente client, acțiuni de server și rute API: acolo se transmite ca argument.
- Nu există redirect după limba browserului.
- Slugurile rămân aceleași în rusă. O pagină rusă fără `ru.publicat = true` dă 404 și nu apare în `hreflang` sau sitemap.

Două capcane:
- **Imagini OG.** Fișierul `opengraph-image.tsx` pus în `app/[limba]` publică adresa internă, cu `/ro/` în ea **[probat]**. De aceea imaginile OG au o rută proprie, `/og/[tip]/[slug]`, iar adresa e scrisă explicit în metadata.
- **`usePathname()`** poate da nepotrivire la hidratare pe pagini statice rescrise din Proxy (`api-reference/functions/use-pathname.md`). Linkul activ din meniu și selectorul de limbă primesc calea de la pagină, ca proprietate, sau se actualizează după montare.

### 3.3 Cod 404 real

Problema: cu `cacheComponents`, un `notFound()` apelat la cerere vine după trimiterea cadrului paginii, deci răspunsul rămâne 200 (`api-reference/file-conventions/loading.md`, „Status codes”). `dynamicParams = false` nu este disponibil (`api-reference/file-conventions/route-segment-config/dynamicParams.md`).

Rezultatul probelor:

| Configurație | Prima cerere, slug inexistent | A doua cerere |
|---|---|---|
| pagină obișnuită cu `generateStaticParams` | **200** | 404 |
| aceeași pagină cu `ensureStatic = "navigation"` | **404** | 404 |

Cu `ensureStatic = "navigation"`, Next.js așteaptă rezultatul static complet înainte să răspundă (`api-reference/file-conventions/route-segment-config/ensureStatic.md`), iar un `notFound()` din timpul prerandării își păstrează codul. La fel, `permanentRedirect()` dă 308 real **[probat]**. Cu `ensureStatic`, prima cerere dă 404 și pentru Googlebot, Bingbot și `facebookexternalhit` **[probat]**. La pagina obișnuită, prima cerere a dat 404 pentru Bingbot și `facebookexternalhit`, dar **200 pentru Googlebot** **[probat]**. O verificare făcută numai cu alți roboți ar ascunde problema.

Reguli obligatorii pentru fiecare rută publică cu slug:

```tsx
export const ensureStatic = "navigation";
export const instant = false;             // pagina are voie să aștepte la navigare

export async function generateStaticParams() {
  const produse = await listaSluguriProduse();
  return produse.length ? produse : [{ slug: "__gol__" }];
}

export default async function Pagina({ params }: PageProps<"/[limba]/produs/[slug]">) {
  const { slug } = await params;            // în afara oricărui <Suspense>
  const produs = await getProdus(slug);     // use cache
  if (!produs) {
    // numai cereri fără parametri: pe celelalte le-a tratat deja Proxy (3.4)
    const destinatie = await getRedirect(`/produs/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }
  // ...
}
```

- Fără `loading.tsx` și fără `<Suspense>` deasupra verificării.
- `instant = false` este obligatoriu lângă `ensureStatic` (adăugat în Task 02). Fără el, `next build` trece, dar `next dev` raportează pe fiecare pagină cu slug „URL data during prerendering or a navigation”, iar la un slug inexistent o eroare internă „did not produce a static shell” **[probat]**. Nu schimbă codul 404 și nu relaxează validarea `ensureStatic` (`api-reference/file-conventions/route-segment-config/instant.md`).
- Adresele de sub un prefix fără limbă nu trec prin rescriere, deci `/api/cos` s-ar potrivi cu `app/[limba]/cos`. Fiecare prefix din `prefixeFaraLimba` are de aceea o rută catch-all care răspunde 404 (`app/api/[[...cale]]`, `app/(panou)/panou/[...cale]`); rutele reale, mai specifice, au prioritate. Verificarea limbii din `app/[limba]/layout.tsx` rămâne ca a doua protecție, dar dacă se ajunge la ea, `next dev` raportează „Could not validate `instant`” **[probat]**.
- Fără `cookies()`, `headers()` sau `searchParams` în pagină. `ensureStatic` oprește build-ul dacă apar, deci greșeala se vede imediat.
- `generateStaticParams` trebuie să returneze cel puțin o valoare (`api-reference/functions/generate-static-params.md`). Când nu există nicio ofertă sau niciun articol, se returnează `__gol__`, care dă 404; build-ul trece și elementele adăugate ulterior funcționează **[probat]**.
- Rutele care nu există deloc (`/xyz`, `/produs`, `/produse/a/b`) ajung la `global-not-found.tsx`, cu 404 și HTML complet **[probat]**.

Limite cunoscute:
- `app/[limba]/not-found.tsx` pune singur antetul și subsolul, fiindcă este deasupra grupului `(magazin)`.
- La slug inexistent, conținutul paginii 404 se desenează în browser; HTML-ul inițial are codul 404 și `noindex`, dar nu are H1 **[probat]**. Google ignoră conținutul paginilor 404, iar vizitatorul vede pagina normală cu antet.
- Fiecare slug inexistent cerut lasă fișiere în `.next/server/route-cache` **[probat]**. Un robot poate umple discul. Măsuri: slugurile care nu respectă `^[a-z0-9-]{1,80}$` sunt rescrise în Proxy spre o rută inexistentă și primesc 404 din `global-not-found` **[probat]**; Caddy limitează cererile pe IP cu un modul suplimentar (secțiunea 10); fiecare publicare pornește cu un dosar curat.

### 3.4 Domenii, `www`, `https`, majuscule, slash final

Ghiduri: `api-reference/file-conventions/proxy.md`, `guides/redirecting.md`.

`proxy.ts` calculează adresa finală completă și face un singur redirect 308. Google tratează 308 ca pe 301, iar regulile proiectului acceptă ambele. Ordinea:

1. **Normalizare.** Calea devine cu litere mici, fără slash final și fără `/ro`.
2. **Trebuie mutată?** Da, dacă gazda nu e `apapotabila.md`, protocolul nu e `https` sau calea normalizată diferă de cea cerută.
3. **Căutare în tabela de redirecturi**, dacă este adevărată cel puțin una: adresa trebuie mutată, cererea are parametri, primul segment nu e în registrul rutelor.
4. **Un singur redirect**, dacă adresa trebuie mutată sau există o destinație. Parametrii se păstrează.
5. **Altfel**, rescriere internă spre `/ro/...`.

```ts
const ceruta = request.nextUrl.pathname;
const cale = normalizeaza(ceruta);
const muta = gazdaSauProtocolGresit || cale !== ceruta;
// _rsc este parametrul intern al navigării Next.js, nu al vizitatorului
const areParametri = [...request.nextUrl.searchParams.keys()].some((k) => k !== "_rsc");

let destinatie: string | null = null;
if (muta || areParametri || !esteInRegistru(cale)) destinatie = await cautaRedirect(cale);
if (muta || destinatie) {
  return NextResponse.redirect(new URL((destinatie ?? cale) + request.nextUrl.search, origine), 308);
}
```

**De ce contează parametrii.** O pagină statică nu poate citi `searchParams`, deci `permanentRedirect()` din pagină i-ar pierde, de exemplu `utm` sau `gclid` dintr-o reclamă spre un slug vechi. Pagina rezolvă numai cererile fără parametri, la o adresă deja corectă. Restul le rezolvă Proxy.

Probe, pe `next build` + `next start` **[probat]**. Fără alt domeniu scris, gazda este `https://apapotabila.md`:

| Cerere | Rezultat |
|---|---|
| `/produs/vechi` | 308, `/produs/apa-9-l` |
| `/produs/vechi?utm=1` | 308, `/produs/apa-9-l?utm=1` |
| `/PRODUS/Vechi/?utm=1` | 308, `/produs/apa-9-l?utm=1` |
| `/ro/produs/vechi?utm=1` | 308, `/produs/apa-9-l?utm=1` |
| `/pagina-veche?x=1`, în afara registrului | 308, `/produse?x=1` |
| `/PRODUSE/?a=B&a=C` | 308, `/produse?a=B&a=C` |
| `/produse?tip=x` | 200, fără redirect |
| `/produs/apa-9-l?gclid=a&utm=2` | 200, fără redirect |
| `/produs/nu?utm=1`, `/xyz?x=1` | 404 |
| `http://apapotabila.md/` | 308, `https://apapotabila.md/` |
| `http://aquatodoor.md/produs/apa-9-l?utm=1&x=2` | 308, `https://apapotabila.md/produs/apa-9-l?utm=1&x=2` |
| `https://www.apapotabila.md/PRODUSE/?a=B` | 308, `https://apapotabila.md/produse?a=B` |
| `http://aquatodoor.md/Produs/VECHI/?q=1` | 308, `https://apapotabila.md/produs/apa-9-l?q=1` |

Toate redirecturile se fac într-un singur salt. Aceste cazuri devin teste automate în Task 08.

Condiții:
- `skipTrailingSlashRedirect: true` în `next.config.ts`, altfel Next.js elimină singur slash-ul final înainte de Proxy și apar două salturi.
- Redirecturile de majuscule nu se pot face în `next.config.ts`: potrivirea ignoră literele mari și ar intra în buclă (`api-reference/config/next-config-js/redirects.md`).
- Serverul web trimite și cererile `http` spre aplicație, cu `X-Forwarded-Proto`, în loc să facă întâi propriul redirect. Configurația Caddy se probează în Task 24 **[neverificat]**.
- Redirectul de domeniu se face numai pentru gazdele proprii (cele două domenii, cu și fără `www`), în orice mediu. `localhost`, adresele IP și domeniile de test nu sunt atinse (Task 08).
- Când în față e un proxy cu TLS, `request.nextUrl` al unei cereri locale poate avea protocolul `https`, iar serverul Next.js vorbește numai `http`: apelul intern spre `/api/redirect` folosește `http` pe adresele locale (Task 08).
- Un slug inexistent primește 404-ul tot din Proxy, prin rescriere spre o adresă care nu există: `notFound()` din pagină trimite un document gol, desenat abia de JavaScript. Proxy întreabă `/api/redirect?cale=…&pagina` numai la încărcarea documentului (`sec-fetch-dest`; antetul `rsc` nu ajunge în Proxy) și ține minte 60 de secunde adresele care există. Dacă ruta nu răspunde, hotărăște pagina (Task 08).
- Cheia din tabela de redirecturi este calea decodificată, cu litere mici, aceeași la salvare și la căutare (`cheieCale`), ca adresele vechi cu diacritice să se potrivească.

Tabela de redirecturi stă în MongoDB. `use cache` nu funcționează în Proxy, de aceea căutarea trece prin ruta internă `/api/redirect`, după modelul din `guides/redirecting.md`.

**Costul:** un apel intern, din cache, la fiecare cerere cu parametri, inclusiv la filtre deschise direct și la vizitele din reclame. În probă, 20 de cereri cu parametri au însemnat 20 de apeluri interne și nicio citire din baza de date; răspunsul median a crescut de la circa 2 ms la 7 ms, local. Navigarea internă Next.js la adresa corectă nu face niciun apel; încărcarea unui document cu slug face cel mult unul pe minut pentru fiecare adresă (mai jos). Dacă ruta internă nu răspunde într-o secundă, Proxy continuă fără ea: adresa se normalizează, iar slugul vechi îl rezolvă pagina, fără parametri. Este un compromis acceptat pentru cazul de avarie.

La schimbarea unui slug, în aceeași tranzacție: se salvează slugul, se creează redirectul, redirecturile mai vechi se îndreaptă spre noua adresă și se șterge orice redirect care pleacă de la noul slug. Astfel nu apar lanțuri sau bucle.

### 3.5 Filtre, sortare, paginare

Citirea `searchParams` pe server ar face pagina dinamică. Pagina trimite toată lista în HTML, iar o componentă client citește parametrii cu `useSearchParams()` și filtrează în browser. Lista completă este și conținutul de rezervă al `<Suspense>`, deci produsele și linkurile rămân în HTML-ul de la server **[probat]**.

- Canonical indică mereu pagina fără parametri. Filtrele sunt controale de formular, nu linkuri.
- Fără paginare până la circa 60 de produse într-o categorie. Peste, se folosesc căi reale, `/produse/apa-9-litri/pagina/2`, fiecare cu canonical propriu.

### 3.6 Coș și comandă

- Coșul păstrează în browser doar `slug` și cantitatea (și totalul, pentru antet). Prețurile, stocul și livrarea se cer serverului printr-o acțiune, la deschiderea coșului și la fiecare modificare. Cantitatea se taie la stoc; o comandă online are cel mult 200 de bucăți (`lib/cos/reguli`).
- La trimitere, serverul recalculează totul din baza de date, nu din cache. Dacă prețul s-a schimbat între timp, clientul vede diferența și confirmă din nou.
- `/comanda/confirmare` primește o cheie aleatorie, nu numărul comenzii, și arată numai telefonul mascat și localitatea.
- Comanda de pe site (`lib/comenzi/actiuni`, `lib/date/comanda-publica`) trece prin aceeași `creeazaComanda` ca panoul. Protecții: câmp ascuns, cheie de idempotență, cel mult 3 comenzi neconfirmate pe număr, aceeași comandă de la același număr refuzată 10 minute, limite în memorie pe IP (ultima valoare din `X-Forwarded-For`, adăugată de proxy), pe număr și pe tot site-ul. Capacitatea unui interval se numără pe toată ziua și se aplică și în panou.
- Metodele de plată vin din `lib/plati`: la lansare numerar la livrare, plus transfer pentru firme. Plata online intră prin `ProcesatorPlata`, după contract.
- Notificările (`lib/notificari`, `lib/email`) pleacă prin `after()`, o singură dată, fără reîncercare: email clientului (dacă l-a lăsat) și proprietarului (`EMAIL_NOTIFICARI`), mesaj pe Telegram. Fără chei, în dezvoltare și test se scriu în `DOSAR_MESAJE` (implicit `.date-locale/`). Comanda rămâne oricum în panou.

### 3.7 Stările unei oferte

| Stare | Condiție | Pagină | Bannere și liste | Sitemap |
|---|---|---|---|---|
| Programată | nu a început niciodată | 404 | nu | nu |
| Activă | în perioadă | 200, cu buton de cumpărare | da | da |
| Expirată, revine | s-a încheiat, `recurenta` | 200, „încheiată”, cu alternative, fără preț redus | nu | da |
| Expirată, nerecurentă | s-a încheiat | 200, `noindex`, „încheiată”, cu alternative, până la retragere | nu | nu |
| Retrasă | `retrasaLa` completat | 308 spre înlocuitor sau `/oferte` | nu | nu |

## 4. Datele în MongoDB

### 4.1 Imbricat sau referință

Regula: se imbrică ce aparține unui singur document, se citește mereu cu el și are mărime limitată. Se face referință la ce are viață proprie.

| Date | Mod | Motiv |
|---|---|---|
| Compoziție, imagini, SEO, întrebări, traducere rusă | imbricat | se afișează numai cu părintele |
| Reduceri la cantitate, componentele pachetului | imbricat | listă scurtă, se editează cu produsul |
| Liniile, adresa, firma și zona din comandă | **imbricat, copie** | comanda păstrează numele și prețul din momentul cumpărării |
| Istoricul stărilor comenzii | imbricat | câteva intrări |
| Adresele clientului, prețurile negociate | imbricat | puține, se citesc cu părintele |
| Categoria produsului, autorul și categoria articolului | referință | un document pentru mulți |
| Produsele unei oferte, produsele asociate | listă de ID-uri | mulți la mulți, listă mică |
| Comenzile clientului | referință | cresc nelimitat |
| Istoricul prețurilor, jurnalul panoului | colecții separate | cresc nelimitat |
| Cererile de retur | colecție separată, cu referință la comandă | au stare proprie și pot veni cu un număr de comandă greșit |
| Coșurile salvate | colecție separată | se șterg automat la expirare |

### 4.2 Reguli

- **Bani:** întregi, în bani. `4500` înseamnă 45,00 lei. Prețul pe litru se calculează la afișare: `pret * 1000 / (volumMl * unitati)`, rotunjit o singură dată, în `lib/preturi`.
- **Prețul de la comandă:** `LinieComanda` copiază `nume`, `sku`, `pretLista` și `pretUnitar`. Modificarea produsului nu atinge comenzile existente.
- **Preț vechi:** se afișează numai dacă `IstoricPret` arată că prețul a fost real. Fiecare schimbare de preț din panou scrie o intrare.
- **Stocul unui pachet** se calculează din componente. La vânzare scade stocul componentelor.
- **Timp:** în baza de date UTC, la afișare `Europe/Chisinau`.
- **Date de test:** `esteTest = true`. `check:launch` eșuează cât timp există vreunul, în orice colecție. Nu au câmpul `IstoricPret`, `Jurnal` și `Contor` (se golesc împreună cu datele de test), `Setari` (un singur document, cu valori reale verificate separat) și `Redirect` (`check:launch` cere ca fiecare destinație să răspundă cu 200).
- **Retur (Task 19):** formularul scrie în `CerereRetur`, nu în `MesajContact`. Cererea se leagă de comandă numai dacă numărul și telefonul se potrivesc; altfel rămâne nelegată, pentru operator.
- **Coș abandonat (Task 22):** coșul obișnuit rămâne în browser. `CosSalvat` se creează numai când clientul își lasă emailul **și** bifează acordul. Păstrează momentul și textul acordului, trimite cel mult un email și se șterge la `expiraLa` (propunere: 30 de zile, de confirmat în Task 20).

### 4.3 Comanda și stocul

Totul într-o singură tranzacție Prisma:

1. `updateMany({ where: { id, stoc: { gte: cantitate } }, data: { stoc: { decrement: cantitate } } })`. Dacă rezultatul e 0, tranzacția se anulează cu „stoc insuficient”.
2. `Contor` crește cu 1 și dă numărul comenzii.
3. Se creează comanda, cu `cheieIdempotenta` unică. Un dublu click produce o singură comandă.

Eroarea `P2034` (conflict de scriere) se reia de câteva ori, cu pauză crescătoare. Emailul și notificarea pleacă după tranzacție, niciodată în ea.

Probă: opt comenzi simultane la un stoc de 5 au produs exact cinci comenzi, cu numere consecutive, și stoc final 0 **[probat]**.

### 4.4 Indexuri

Indexurile din schemă acoperă listele și filtrele din site și panou. Cele importante:

| Colecție | Index | Folosit la |
|---|---|---|
| Produs, Categorie, Oferta, Articol, PaginaStatica | `slug` unic | pagina publică |
| Produs | `publicat, categorieId, ordine` | liste |
| Oferta | `publicat, incepeLa, seTerminaLa`; `produseIds` | oferte active; oferta unui produs |
| Comanda | `numar`, `cheiePublica`, `cheieIdempotenta` unice | căutare, confirmare, dublu click |
| Comanda | `stare, creatLa`; `clientId, creatLa`; `telefon`; `livrareData, zonaId` | panou, ruta zilei |
| Redirect | `deLa` unic; `catre` | redirect; evitarea lanțurilor |
| CerereRetur | `stare, creatLa`; `comandaId` | panou; returul unei comenzi |
| CosSalvat | `cheie` unică; `emailTrimisLa, comandaId, actualizatLa` | linkul de revenire; sarcina de trimitere |

**Capcană:** în MongoDB, `@unique` pe un câmp opțional respinge al doilea document fără valoare. Doi clienți fără email dau eroarea `P2002` **[probat]**. `Client.email` rămâne neunic în schemă, iar scriptul `scripts/indexuri.mts` creează un index parțial:

```js
await prisma.$runCommandRaw({
  createIndexes: "Client",
  indexes: [{
    key: { email: 1 }, name: "client_email_unic", unique: true,
    partialFilterExpression: { email: { $type: "string" } },
  }],
});
```

Indexul permite clienți fără email, respinge dublurile și rezistă la un nou `prisma db push` **[probat]**.

Același script creează ștergerea automată a coșurilor expirate:

```js
await prisma.$runCommandRaw({
  createIndexes: "CosSalvat",
  indexes: [{
    key: { expiraLa: 1 }, name: "cos_expira", expireAfterSeconds: 0,
    partialFilterExpression: { expiraLa: { $type: "date" } },
  }],
});
```

`partialFilterExpression` este necesar și aici: un index TTL obișnuit este **șters** de următorul `db push`, cel parțial rămâne **[probat]**. În probă, coșul expirat a dispărut în circa un minut **[probat]**. `npm run db:push` rulează oricum scriptul după fiecare aplicare a schemei. Nu citi indexurile cu `listIndexes` prin Prisma: răspunsul conține `$type` și Prisma 6.19.3 se oprește cu eroare **[probat]**.

### 4.5 Limitele Prisma cu MongoDB

- Fără Prisma Migrate. Schimbările de structură care ating date existente se fac prin scripturi numerotate în `scripts/migrari/`.
- Un câmp lipsă și unul `null` sunt diferite: filtrul `{ camp: null }` nu găsește documentele fără câmp. Se folosește `OR` cu `isSet: false`.
- Fără `Decimal`, `@@id` și `autoincrement()`. De aici sumele în bani și colecția `Contor`.

Sursa: [documentația Prisma v6 pentru MongoDB](https://www.prisma.io/docs/v6/orm/overview/databases/mongodb).

Schema completă este în Anexa A. A fost validată cu `prisma validate` și aplicată cu `prisma db push` pe o bază goală, cu Prisma 6.19.3 **[probat]**.

## 5. Cache și invalidare

Ghiduri: `api-reference/directives/use-cache.md`, `api-reference/functions/cacheTag.md`, `updateTag.md`, `revalidateTag.md`, `cacheLife.md`, `guides/how-revalidation-works.md`.

Interogările Prisma nu intră singure în cache. Fiecare funcție publică de citire arată așa:

```ts
export async function getProdus(slug: string) {
  if (!(await listaProduse()).some((p) => p.slug === slug)) return null;
  return citesteProdus(slug); // cea cu "use cache"
}
```

- **O funcție `use cache` nu primește ca argument ce alege vizitatorul** (corectat în Task 09). Cache-ul implicit măsoară numai octeții rezultatului, iar o intrare `null` ține ocupați circa 25 KB: 20.000 de adrese inventate lăsau în memorie +511 MB **[probat]**. La funcțiile din cache ajung numai slugurile din lista publicată; tabela de redirecturi se citește întreagă, într-o singură intrare; citirea din bază stă mereu în `use cache`, altfel o pagină cu `ensureStatic` dă 500 când baza răspunde mai lent.
- Un produs creat la o adresă care dădea 404 apare imediat: salvarea invalidează și lista **[probat]**.
- Funcțiile din cache nu citesc sesiunea și nu primesc date personale.

| Profil | `stale` | `revalidate` | `expire` | Pentru |
|---|---|---|---|---|
| `catalog` | 5 min | 1 oră | 30 zile | produse, categorii, zone |
| `oferte` | 5 min | 1 min | 1 oră | oferte, bannere |
| `continut` | 5 min | 1 zi | 1 an | articole, pagini, redirecturi |

Profilurile se definesc în `next.config.ts`. `ensureStatic` cere `expire` de minimum 5 minute și `stale` de minimum 30 de secunde; toate trei respectă limitele. `revalidate` este plasa de siguranță, nu mecanismul principal.

**`stale` de minimum 5 minute** (corectat în Task 02). Sub 5 minute, datele intră în prerandare, dar sunt scoase din App Shell (`api-reference/functions/cacheLife.md`, „Prerendering behavior”). Cu `partialPrefetching`, orice pagină care le citește dă atunci în `next dev` eroarea „URL data during prerendering or a navigation”, deși build-ul trece **[probat]**. `oferte` avea 1 minut și strica `/oferte`. Efectul schimbării: browserul poate păstra până la 5 minute o listă de oferte deja primită. Salvarea din panou o golește (`updateTag`), iar prețul și perioada ofertei se verifică pe server la comandă.

**Cine invalidează:**

| Eveniment | Metodă | Etichete |
|---|---|---|
| Salvare produs | `updateTag` în acțiunea din panou | `produse`, `produs:slug` vechi și nou, `redirecturi` |
| Salvare ofertă sau banner | `updateTag` | `oferte`, `oferta:slug`, `bannere`, `produse` |
| Salvare articol, pagină, zonă, setări | `updateTag` | eticheta colecției și a documentului |
| Comandă care epuizează sau readuce stocul | `updateTag` | `produse`, `produs:slug` |
| Început sau sfârșit de ofertă ori banner | `instrumentation.ts` cheamă la 30 s `/api/sarcini/oferte`, care face `revalidateTag(eticheta, { expire: 0 })`; în browser, `PanaLa` ascunde la termen | `oferte`, `bannere`, `produse` |
| Pornirea serverului, publicare, import direct în bază | apel la `/api/invalideaza`, `revalidateTag("tot", { expire: 0 })` | `tot` |

Acțiunile de server golesc prin `lib/date/goleste.ts`, nu direct: `updateTag` imediat și `revalidateTag` încă o dată după 3 secunde, fiindcă Next.js datează pagina la sfârșitul randării și una începută înainte de salvare ar rămâne veche. `updateTag` merge numai în acțiuni de server și face ca următoarea cerere să aștepte datele noi. În rutele API se folosește `revalidateTag` cu `{ expire: 0 }`. Site-ul arată starea stocului, nu numărul de bucăți, ca să nu se regenereze pagina la fiecare comandă.

Probă: după salvarea din panou, prețul nou apare la următoarea cerere, produsul nou apare în listă, iar adresa lui trece din 404 în 200, fără redeploy **[probat]**.

**Capcană: repornirea.** Paginile regenerate se păstrează pe disc, dar lista etichetelor invalidate stă numai în memorie. Dacă se salvează un preț și serverul repornește înainte ca pagina să fie vizitată, site-ul arată din nou prețul vechi **[probat]**. La fel, o modificare făcută direct în bază nu se vede **[probat]**. De aceea, după fiecare pornire se apelează `/api/invalideaza`, protejat cu o cheie (din Task 24 o face singur `instrumentation.ts`); apelul readuce datele corecte **[probat]**. Prețul din comandă vine oricum din baza de date.

**Mai multe servere:** etichetele sunt locale fiecărui proces. Arhitectura pornește cu un singur proces. Al doilea ar cere un `cacheHandlers` comun, de exemplu cu Redis.

## 6. Panoul de administrare

Ghiduri: `guides/authentication-with-cache-components.md`, `guides/data-security.md`, `api-reference/config/next-config-js/serverActions.md`.

- În același proiect, la `/panou`, cu layout rădăcină propriu. `noindex`, blocat în `robots.txt`.
- Layout-ul citește sesiunea și setează `instant = false`: panoul poate aștepta serverul.
- **Cum e făcut (Task 07):** nu există rute HTTP de autentificare; intrarea, codul și ieșirea sunt acțiuni de server care apelează `auth.api`. Codul din aplicație este obligatoriu pentru orice cont care nu e de test; conturile de test sunt refuzate când `MEDIU=productie`. Previzualizarea ciornelor cu Draft Mode nu este încă făcută, iar stocarea R2 se adaugă când există contul.
- **Autentificare:** Better Auth. Personalul intră cu email, parolă și cod din aplicație (TOTP). Clienții intră cu un cod primit pe email, fără parolă (Task 17). Nu există înregistrare publică pentru personal: primul administrator se creează cu `npm run panou:admin`, restul din panou.
- Modelele de autentificare (utilizator, sesiune, cont, verificare) le generează Better Auth în Task 07, cu câmpul `rol` în plus. Compatibilitatea declarată include Next 16, React 19 și Prisma 6; adaptorul cu MongoDB se probează la începutul Task 07 **[neverificat]**. Rezerva: sesiuni proprii, cu cheie aleatorie păstrată ca hash în baza de date.

| Zonă | Administrator | Editor | Operator |
|---|---|---|---|
| Produse, categorii, oferte, bannere, texte, SEO | da | da | vede |
| Prețuri și reduceri | da | nu | vede |
| Stoc | da | nu | da |
| Comenzi, clienți, cereri de la firme | da | nu | da |
| Articole, pagini, redirecturi | da | da | nu |
| Zone de livrare, setări, utilizatori, jurnal | da | nu | nu |

„Prețuri și reduceri” cuprinde tot ce schimbă ce plătește sau primește clientul: publicarea, perioada și retragerea unei oferte, produsele și valoarea ei, iar la produs prețul, garanția, felul, volumul, sticlele în bax, componentele și reducerile la cantitate. În `lib/panou/entitati.ts` acestea poartă `scriu: drept.preturi`.

- **Drepturile se verifică în fiecare acțiune**, prin `cereRol(...)` în `lib/date`, nu în Proxy sau numai în layout. Acțiunile de server pot fi apelate direct prin POST.
- Fiecare acțiune validează intrarea cu Zod, scrie în `Jurnal` și invalidează etichetele.
- Previzualizarea ciornelor folosește Draft Mode (`guides/draft-mode.md`), care ocolește cache-ul. Funcționează și pe paginile cu `ensureStatic`: redactorul vede ciorna, publicul vede varianta publicată **[probat]**.
- Câmpurile de SEO arată lungimea și o previzualizare. Textul alternativ e obligatoriu la publicare.

## 7. Elementele 3D fără încetinirea paginilor

Ghiduri: `guides/lazy-loading.md`, `api-reference/components/image.md`, `guides/preserving-ui-state.md`.

Modificat în Task 06: o singură scenă animată, pe prima pagină (decizia proprietarului), făcută ca fotografie animată. Pânza WebGL desenează numai apa peste randarea statică, iar undele sunt filme randate dinainte cu același trasor (`docs/design.md`, secțiunea 8). Nu există modele încărcate în browser, deci nici `public/3d/`. Unde textul de mai jos descrie scene cu transmisie reală, caustice calculate sau mai multe componente 3D, nu se mai aplică. Greutatea codului 3D o măsoară `teste/scena.spec.ts`; `npm run check:3d` verifică straturile și amprenta temei.

Modificat din nou, la cererea proprietarului: scena de sus folosește același motor ca peisajele (`componente/3d/peisaj/`, WebGL direct), iar `three`, `lib/3d/`, `componente/3d/motor/` și `scripts/randare/` au fost scoase. Unde mai jos se vorbește de `three`, `createRoot` sau `erou-scena.json`, textul e istoric; starea de azi: `docs/design.md`, secțiunile 1.1 și 8.

Modificat ulterior, la cererea proprietarului: pe lângă scena de sus există trei peisaje (vale, izvor, lac), cu motor propriu, de câțiva KB (`componente/3d/peisaj/`; `docs/design.md`, secțiunea 8). Rămâne activă cel mult o scenă.

### 7.1 Principiul

Fiecare scenă are două straturi cu aceeași dimensiune: o randare statică de calitate, aflată în HTML, și scena vie, care o înlocuiește lin dacă dispozitivul poate. Pagina este completă și frumoasă numai cu primul strat.

```tsx
// componentă de server
<Scena nume="izvor" raport="16/10" raportMobil="4/5" alt={dict.acasa.scenaAlt} />
```

Ordinea încărcării:

1. **Server:** H1, text, buton și randarea statică, într-un container cu `aspect-ratio` fix. În hero, imaginea folosește `loading="eager"` și `fetchPriority="high"`; `priority` este depreciat în Next.js 16. Cu decupaje diferite pe mobil și desktop, `<picture>` încarcă una singură.
2. **Pornitorul:** o componentă client mică, fără `three`. Verifică `prefers-reduced-motion`, economisirea de date, memoria, nucleele și WebGL2. Dacă o condiție pică, se oprește aici.
3. **Așteptarea:** evenimentul `load`, apoi timp liber al procesorului, apoi apropierea scenei la 200 px de ecran.
4. **Descărcarea:** `next/dynamic` cu `ssr: false`, randat numai după pasul 3. `ssr: false` funcționează numai într-o componentă client. Un import obișnuit ar pune `three` în pagină.
5. **Schimbul:** scena apare prin `opacity`, după primul cadru complet desenat. Dimensiunile nu se schimbă, deci CLS rămâne 0.

```
componente/3d/
  Scena.tsx           server: container, randare statică
  Pornitor.tsx        client: detectare, așteptare, import()
  coordonator.ts      o singură scenă activă
  calitate.ts         nivelurile
  motor/              createRoot, extend, lumină, materiale comune
  modele/             variantele ușoare ale celor din lib/3d
  scene/              izvor, sticla, pachet, nivel
public/3d/            modele comprimate
resurse/randari/      randările statice (Task 05)
```

### 7.2 Bugetul de 300 KB

Măsurat cu esbuild, minimizat și gzip, fără React, pentru `three` 0.188.0, `@react-three/fiber` 9.8.2, `@react-three/drei` 10.7.9:

| Conținut | Gzip |
|---|---|
| `<Canvas>` din fiber | 253 KB |
| `<Canvas>` + transmisie, mediu, încărcător GLTF și Meshopt | 299 KB |
| `createRoot` + `extend` numai cu clasele folosite | 195 KB |
| `createRoot` + transmisie + monitor de performanță | **201 KB** |
| cele de mai sus + încărcător GLTF și Meshopt | 229 KB |

`<Canvas>` înregistrează tot pachetul `three`, deci consumă aproape tot plafonul înainte de prima scenă. Folosim `createRoot` și `extend` explicit. Rămân 70-100 KB pentru scene. Un test (`teste/scena.spec.ts`) măsoară build-ul real și eșuează peste 300 KB.

- Importurile din `drei` se fac pe fișier, `@react-three/drei/core/...`.
- Sticla, paharul și recipientul se modelează în cod, prin profil rotit. Piatra poate fi un model comprimat Meshopt, al cărui decodor vine în pachet. Implicit, `drei` descarcă decodorul Draco și mediile HDR de pe servere externe: nu le folosim. Lumina se construiește în cod.

### 7.3 Aspectul și nivelurile de calitate

Direcția: filmare de produs, dimineața, la izvor. Lumină laterală caldă-neutră, umbre moi, un singur punct de strălucire pe sticlă, apă puțin adâncă și limpede.

| Nivel | Când | Refracție | Caustice, condens | Rezoluție |
|---|---|---|---|---|
| Înalt | desktop cu placă grafică bună | transmisie reală, cu grosime | textură animată, picături cu normală | până la 2x |
| Mediu | telefoane bune, laptopuri | transmisie la rezoluție mică | textură animată | până la 1,5x |
| Static | restul, sau la cerere | randare pregătită la nivel înalt | incluse în imagine | |

Scena pornește de la nivelul estimat și coboară dacă media cadrelor scade sub 45 pe secundă. Pe nivelul redus, sub 40 pe secundă revine la randarea statică.

### 7.4 O singură scenă activă

- `coordonator.ts` ține evidența scenelor vizibile și dă dreptul de randare celei mai apropiate de centru. Celelalte arată randarea statică.
- Scena ieșită din ecran se oprește. La mai mult de un ecran distanță, contextul WebGL se eliberează.
- Cu `cacheComponents`, Next.js ține ascunse până la 3 pagini vizitate în loc să le demonteze. Efectele se curăță la ascundere, deci eliberarea scenei stă în funcția de curățare a efectului. Task 06 verifică prin navigare repetată că nu se adună contexte WebGL.
- Stropul la adăugarea în coș, picăturile și relieful bannerelor sunt SVG și CSS, nu WebGL. Pot apărea lângă o scenă activă.
- Derularea mișcă doar camera. Pagina nu blochează și nu preia derularea.

### 7.5 Unde apare fiecare componentă

| Componentă | Pagini | Varianta statică |
|---|---|---|
| Scena izvorului | `/` | hero, desktop și mobil |
| Sticla interactivă | `/produs/[slug]`, categorii | câte una pe volum |
| Pachetul care se compune | `/oferte/[slug]`, `/produse/pachete` | pe cantitățile standard |
| Nivelul apei | `/`, `/pentru-companii` | recipient plin pe trepte, SVG peste randare |
| Detalii mici | tot site-ul | fără mișcare |

Fără 3D: paginile legale, `/cos`, `/comanda`, panoul.

### 7.6 Randările statice și testarea

- Modificat în Task 05: randările sunt fotografice (path tracing, `npm run randari`, `docs/design.md`), cu fundal propriu, în `resurse/randari/`. Se importă static, deci adresa lor are amprenta conținutului. Modelele comune sunt în `lib/3d/`.
- `erou-scena.json` reține amprenta temei (`amprentaTema()` din `lib/culoare.ts`). Dacă tema se schimbă și randările nu, `npm run check:3d` eșuează și spune ce comandă trebuie rulată. Este singurul pas suplimentar la schimbarea culorilor.
- `?scena=3d` și `?scena=static` forțează varianta. Cu `&cadenta=libera`, scena forțată nu mai revine la imagine din cauza cadrelor lente, ca testele să nu depindă de viteza procesorului. Parametrii se citesc în browser și sunt ignorați când `MEDIU=productie`.

## 8. De la temă la tot site-ul

Modificat în Task 03: proprietarul a precizat că limita de cinci culori era doar un exemplu. Rămâne obligatoriu ca toate culorile de bază să stea într-un singur fișier, iar o schimbare acolo să se vadă peste tot.

```
config/theme.ts   culorile de bază (14), fiecare cu un rol
      |
config/nuante.ts  rețete: { nume, din, cu, procent }
      |
      +-- lib/culoare.ts: css()  -> color-mix(in oklab, ...) în :root -> Tailwind, SVG
      +-- lib/culoare.ts: hex()  -> aceeași formulă în TypeScript
                                      -> 3D, imagini OG, email, manifest, theme-color, contrast
```

**Culori de bază:** `primary`, `secondary`, `accent` (brand și acțiuni); `nature`, `adanc`, `spuma`, `piatra`, `nisip` (natură și materiale); `fundal`, `suprafata`, `ink` (suprafețe și text); `succes`, `avertizare`, `eroare` (stări). O culoare se adaugă în temă când are un rol propriu; borderele, umbrele și stările de hover se derivă. O nuanță se definește o singură dată:

```ts
{ nume: "linie", din: "ink", cu: "suprafata", procent: 12 }
```

| Destinație | Cum primește culoarea |
|---|---|
| CSS | componenta `<StilTema/>` scrie variabilele `--tema-*` în `:root`. Este folosită în ambele layout-uri rădăcină și în `global-not-found.tsx`, care nu moștenește layout-ul |
| Tailwind 4 | `--color-*: initial` și `--shadow-*: initial` elimină culorile și umbrele implicite, apoi `@theme static inline` din `globals.css` leagă `--color-<nume>` de `--tema-<nume>`. O clasă ca `bg-sky-500` nu mai produce nimic |
| SVG | `currentColor` și `var(--color-...)` |
| 3D (Task 06) | uniforme și materiale create din `hex()` la inițializarea scenei. Randările statice se regenerează (7.6) |
| Imagini OG | ruta `/og/pagina/<id>`. `ImageResponse` acceptă doar o parte din CSS, deci primește `hex()` în stiluri. Adresa poartă `?v=<amprenta temei>`, ca să nu rămână în cache imaginea veche |
| Email (Task 15) | `culoriHex()` în stiluri inline: clienții de email nu suportă sigur variabile CSS sau `color-mix()` |
| `theme-color`, manifest, iconiță | `hex()` în `viewport`, `app/manifest.ts`, `app/icon.tsx` |

O schimbare de temă cere reconstruirea site-ului.

Tailwind citește clasele numai din `app/` și `componente/` (`source(none)` și `@source` în `globals.css`), ca exemplele din teste și documente să nu ajungă în CSS. O clasă scrisă în alt dosar nu se generează.

**Contrast.** `secondary` și `accent` au sub 3:1 pe fundal deschis: nu se folosesc ca text, ci ca fundal cu text `ink` sau decorativ. `nature` (3,2:1) este numai pentru elemente mari; textul verde folosește `succes`. Perechile permise sunt în `config/perechi.ts`.

**Verificări, în `npm run lint`:**
- `check:culori`: nicio culoare scrisă direct și nicio clasă din paleta implicită în afara `config/theme.ts`; fiecare nume e legat în `globals.css`.
- `check:contrast`: fiecare pereche trece WCAG AA, iar clasele `text-*` și `bg-*` din componente sunt printre perechi.

`teste/culori.spec.ts` compară în browser `hex()` cu `color-mix()` pentru fiecare nume **[probat]**, măsoară contrastul textului randat și verifică `theme-color`, manifestul, iconița și imaginea OG. Toate testele au trecut și cu o paletă complet diferită **[probat]**.

## 9. Imagini și fonturi

**Încărcarea din panou.** Ruta `/api/panou/incarca` verifică rolul, tipul real al fișierului și mărimea (maximum 15 MB), scoate metadatele, reduce la 2400 px cu `sharp` și salvează. Nu se folosește o acțiune de server, limitată implicit la 1 MB.

- **Producție:** Cloudflare R2, cu domeniul `img.apapotabila.md`. Domeniul public al unui bucket cere ca zona DNS să fie în același cont Cloudflare ([documentația R2](https://developers.cloudflare.com/r2/buckets/public-buckets/)), deci DNS-ul se administrează acolo.
- **Local:** `./.date-locale/imagini`, servit prin `/media/...`. Aceeași interfață `lib/stocare`, aleasă din variabile de mediu.
- **Nu în `public/`:** Next.js nu e gândit să servească de acolo fișiere apărute după build și le trimite fără cache.
- Numele: `produse/apa-9-l-<amprentă>.webp`. În baza de date se păstrează cheia, dimensiunile și textul alternativ.
- Afișare cu `next/image`, `remotePatterns` limitat la domeniul propriu, AVIF și WebP, `sizes` corect.

**Fonturi.** `Literata` și `Manrope` sunt variabile și au `latin`, `latin-ext`, `cyrillic` în lista instalată a `next/font` (verificat). `subsets: ["latin", "latin-ext"]` stabilește ce se preîncarcă: ă, ș și ț sunt în `latin-ext`. Pentru imaginile OG, fonturile stau în repo ca fișiere reduse: pachetul `ImageResponse` are limita de 500 KB.

## 10. Hosting și costuri

Prețuri verificate pe 27 decembrie 2026, fără TVA.

### Recomandat: server Hetzner + MongoDB Atlas Flex

| Serviciu | Cost lunar | Sursă |
|---|---|---|
| Hetzner CPX22: 2 vCPU, 4 GB, 80 GB NVMe | 16,99 € (Helsinki) sau 19,99 € (Nürnberg) | [hetzner.com](https://www.hetzner.com/cloud/regular-performance/) |
| Copii de rezervă ale serverului, 7 zile | circa 3,4-4 €, dedus din raportul de 20% la planul cel mai mic | aceeași pagină |
| MongoDB Atlas Flex: 5 GB, copie zilnică | 8-30 $ după trafic; 8 $ până la 100 operații pe secundă | [costuri Flex](https://www.mongodb.com/docs/atlas/billing/atlas-flex-costs/) |
| Cloudflare R2 | 0 $ până la 10 GB | [prețuri R2](https://developers.cloudflare.com/r2/pricing/) |
| Resend | 0 $ până la 3.000 emailuri pe lună, maximum 100 pe zi | [resend.com](https://resend.com/pricing) |
| **Total estimat** | **circa 20-24 € + 8-30 $** | |

CPX22 nu este listat la Falkenstein. La verificare, pagina îl arăta temporar indisponibil. Dacă rămâne așa la lansare, următorul din listă este CPX32: 4 vCPU, 8 GB, 160 GB NVMe, 30,49 € la Helsinki.

Domeniile `.md` se plătesc anual. Prețurile găsite diferă mult între revânzători și nu am confirmat tariful registrului **[neverificat]**.

Motivele:
- Toate probele de mai sus au rulat cu `next start`, exact ca pe acest server.
- Un proces permanent păstrează cache-ul în memorie și pe disc; pe servere efemere, `use cache` nu se păstrează între cereri (`api-reference/directives/use-cache.md`).
- Redirectul într-un singur salt e sub controlul nostru, iar costul e fix.

Fără Docker: Node.js instalat direct, aplicația ca serviciu `systemd`, Caddy în față pentru certificate SSL și limitarea cererilor, sarcini programate cu `systemd timer`. Publicarea construiește într-un dosar nou, comută legătura, repornește serviciul și apelează `/api/invalideaza`.

**Limitarea cererilor** nu există în Caddy standard. Folosim modulul [caddy-ratelimit](https://github.com/mholt/caddy-ratelimit), compilat o dată cu `xcaddy build --with github.com/mholt/caddy-ratelimit`. Este un modul terț, deci Caddy se actualizează prin recompilare, nu prin pachetul sistemului; pasul intră în `docs/lansare.md`. Contoarele stau în memorie, suficient pentru un singur server. Formularele, autentificarea și comanda au în plus limitare proprie în aplicație (secțiunea 12), ca protecția lor să nu depindă de serverul web. Configurația se probează în Task 24 **[neverificat]**.

Dezavantajul: cineva trebuie să se ocupe de server. Actualizările de securitate automate și o alertă de disponibilitate se configurează în Task 24.

### Alternativa: Vercel Pro

20 $ pe lună de utilizator, cu 20 $ credit de consum inclus ([prețuri](https://vercel.com/pricing)), plus Atlas. Planul gratuit nu e permis pentru uz comercial, conform [termenilor](https://vercel.com/terms). Se alege dacă nimeni nu poate administra un server. Înainte de mutare trebuie reverificate codul 404 la prima cerere, redirectul într-un singur salt și sarcina la fiecare minut. Codul nu depinde de niciuna dintre variante.

### De ce nu alt plan Atlas

M0 (gratuit) nu are copii de rezervă: bun numai pentru test. M10 pornește de la circa 57 $ și aduce restaurare la un moment ales; se trece la el când Flex ajunge la 500 de operații pe secundă sau 5 GB. Zona clusterului se alege cât mai aproape de server.

Flex face o copie pe zi. Suplimentar, `npm run db:backup` exportă baza în fișiere JSON (în `DOSAR_BACKUP`, implicit `.date-locale/backup`), iar `npm run db:backup -- --restaureaza <dosar>` o reface numai într-o bază goală. Programarea zilnică și mutarea copiei în R2 se fac la lansare (Task 24). Imaginile nu sunt în bază.

## 11. Dezvoltarea locală, fără Docker

| Comandă | Ce face |
|---|---|
| `npm run db:dev` | MongoDB local, un nod în mod replica set, port 27117, date în `./.date-locale/mongo` |
| `npm run db:push` | `prisma db push`, apoi indexurile din `scripts/indexuri.mts` |
| `npm run db:seed` | date marcate ca test, numai într-o bază locală |
| `npm run dev`, `build`, `start` | dacă `DATABASE_URL` e local și baza e oprită, o pornesc pe durata comenzii |
| `npm run panou:admin` | creează sau repune un administrator real |

```
DATABASE_URL="mongodb://127.0.0.1:27117/apa?replicaSet=rs0&directConnection=true"
```

Probat pe Windows, cu `mongodb-memory-server` 12.1.0: tranzacțiile funcționează, iar datele rămân după oprire și repornire **[probat]**. Condiții:

- numele replica setului și portul sunt fixe, motorul e `wiredTiger`, dosarul de date e setat explicit;
- la oprire se apelează `stop({ doCleanup: false })`, altfel datele se pot șterge;
- prima pornire descarcă MongoDB (câteva sute de MB);
- npm 12 blochează scripturile de instalare. După instalare se rulează `npm install-scripts approve prisma @prisma/client @prisma/engines mongodb-memory-server`, care scrie permisiunea în `package.json`.

`npm test` rulează testele pe versiunea de producție (port 3210) și pe `next dev` (port 3211). Next.js permite un singur `next dev` pe proiect, deci `npm run dev` se oprește înainte.

Este nevoie de Node.js 22.18 sau mai nou: scripturile `.mts` rulează direct cu Node, iar `package.json` are `"type": "module"`.

`MEDIU` și celelalte variabile sunt verificate din `next.config.ts`, deci `dev`, `build` și `start` se opresc cu lista problemelor. Valorile de exemplu pentru secrete sunt respinse când `MEDIU=productie`.

Versiuni fixate exact: `prisma` și `@prisma/client` 6.19.3. Clientul Prisma se creează o singură dată pe proces. Build-ul citește produsele din baza de date, deci are nevoie de ea; nu are nevoie de valorile `[DE COMPLETAT]`.

`.gitignore` exclude `.env*`, cu excepția `.env.example`, și exclude `/.date-locale/`.

**Variabile de mediu** (validate la pornire în `lib/mediu.ts`):

| Variabilă | Obligatorie | Rol |
|---|---|---|
| `DATABASE_URL` | da | MongoDB |
| `MEDIU` | da | `local`, `test`, `productie`: indexare, redirect de domeniu, parametrul `scena` |
| `SECRET_AUTH`, `SECRET_INTERN` | da | sesiuni; rutele de invalidare și sarcini |
| `R2_*` | în producție | imagini |
| `RESEND_API_KEY`, `EMAIL_EXPEDITOR` | în producție | local, emailurile se scriu în `./.date-locale/email` |
| `TELEGRAM_*`, `GA4_ID` | nu | funcția lipsește până la completare |

## 12. SEO tehnic și securitate

**Texte pentru Google.** Titlul și descrierea compuse stau într-un singur loc (`lib/seo/compune.ts`) și le folosesc metadata, previzualizarea din panou și refuzul dublurilor (`lib/date/seo.ts`). La produse, volumul și numărul de bucăți rămân oricât ar fi tăiat numele. Dublurile se compară literal, în cod, cu toate paginile indexabile, inclusiv cele compuse și cele fixe: `mode: "insensitive"` pe MongoDB tratează valoarea ca expresie regulată și nu se folosește. Paginile de listare (`/`, `/produse`, `/oferte`, `/blog`) primesc titlu și descriere din „Pagini”.

**Fără JavaScript.** `/cautare` se redă întreagă, fără `<Suspense>` (`instant = false`): altfel rezultatele ar sosi într-un `<div hidden>`.

**Metadata** (`api-reference/functions/generate-metadata.md`). O singură funcție, `metadataPagina` din `lib/seo/metadata.ts`, produce titlul, descrierea, canonicalul absolut, Open Graph, Twitter Card și `hreflang`. Adresele se construiesc din registrul rutelor, niciodată din calea internă cu `/ro`. Paginile sunt complet statice, deci metadata e în `<head>` din HTML-ul inițial. Ce e scris în panou are prioritate; altfel titlul și descrierea se compun din date (`lib/seo/pagini.ts`), iar panoul refuză un titlu sau o descriere folosite deja.

**Imagini Open Graph.** `/og/pagina/<id>` (la build) și `/og/<produs|categorie|oferta|articol|tema>/<slug>` (la cerere, cu cache după conținut). Adresa din metadata conține amprenta temei și a conținutului; antetul nu este `immutable`.

**Medii de test.** `proxy.ts` pune `X-Robots-Tag: noindex, nofollow` cât timp `MEDIU` nu este `productie`. `robots.txt` rămâne același, ca roboții să poată citi `noindex`.

**Verificare.** `npm run check:seo -- <url>` parcurge sitemapul și linkurile interne și cere fiecare link, imagine și ancoră. Pe domeniul principal (sau cu `--productie`) cere lipsa `noindex`; în orice alt loc cere `X-Robots-Tag: noindex`.

**JSON-LD** (`guides/json-ld.md`). `<script type="application/ld+json">` obișnuit, cu `<` înlocuit prin `\u003c`. Datele vin din același obiect ca pagina, deci nu pot fi diferite de ce vede vizitatorul. Generatorii sunt în `lib/seo/date-structurate.ts`, iar pagina îi pune cu `<DateStructurate>`; `<Breadcrumb>` pune singur `BreadcrumbList`. Datele de test (și firimiturile paginilor de test) și câmpurile necompletate nu se publică. Contactul și datele juridice ale firmei intră în `OnlineStore` numai cu `cuDateleFirmei`, de pus când subsolul le arată (Task 10). De conectat când pagina le arată: `livrare` și `retur` la `produs()` (Task 13 și 19), `afacereLocala()` pe `/contact` (Task 18), recenzii numai dacă sunt reale.

**Sitemap** (`api-reference/file-conventions/metadata/sitemap.md`). `use cache`, etichetele colecțiilor, `lastModified` din `actualizatLa`. Fără `new Date()`, care ar fi și neadevărat, și ar genera fișierul la fiecare cerere.

**Politica de securitate a conținutului** (`guides/content-security-policy.md`). Varianta cu nonce cere ca toate paginile să fie dinamice, deci e incompatibilă cu D1 și D4. Folosim o politică fără nonce, cu surse limitate la domeniile proprii și `'unsafe-inline'` pentru scripturile Next.js. Panoul e dinamic și poate primi nonce separat, în Task 23.

**Formulare.** Validare cu Zod pe server, câmp-capcană, limitare pe IP și telefon. `experimental.serverActions.allowedOrigins` nu e necesar cât timp Caddy trimite corect gazda.

**Analiză.** Scripturile GA4 se încarcă numai după acord (Task 20 și 22).

## 13. Ce rămâne de verificat

| Ce | Task |
|---|---|
| Fluiditatea 3D pe telefoane reale și eliberarea contextelor WebGL | 06 |
| Better Auth cu Prisma și MongoDB | 07 |
| Comportamentul site-ului când baza de date nu răspunde | 23 |
| Caddy: un singur salt de la `http`, limitarea cererilor; tranzacțiile pe Atlas Flex | 24 |

## Anexa A. Schema Prisma

Punct de pornire pentru Task 07. Modelele Better Auth se adaugă acolo.

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

// ---------- Tipuri imbricate ----------

type Seo {
  titlu     String?
  descriere String?
  imagineOg String?
}

type Imagine {
  cheie      String // calea în stocare, nu URL-ul complet
  latime     Int
  inaltime   Int
  alt        String
  altRu      String?
  provizorie Boolean @default(false)
}

type Intrebare {
  intrebare String
  raspuns   String
}

type Compozitie {
  calciu        Float?
  magneziu      Float?
  sodiu         Float?
  potasiu       Float?
  bicarbonati   Float?
  sulfati       Float?
  cloruri       Float?
  nitrati       Float?
  mineralizare  Float?
  ph            Float?
  buletinNr     String?
  buletinData   DateTime?
  buletinFisier String?
}

type ReducereCantitate {
  deLa    Int
  procent Int
}

type ComponentaPachet {
  produsId  String @db.ObjectId
  cantitate Int
}

type TraducereRu {
  publicat  Boolean     @default(false)
  nume      String?
  rezumat   String?
  continut  String?
  seo       Seo?
  intrebari Intrebare[]
}

type Adresa {
  localitate String
  strada     String
  bloc       String?
  scara      String?
  etaj       String?
  apartament String?
  interfon   String?
  detalii    String?
}

type DateFirma {
  companieId     String? @db.ObjectId
  denumire       String
  idno           String
  codTva         String?
  adresaJuridica String?
}

type LinieComanda {
  produsId        String  @db.ObjectId
  sku             String
  nume            String
  slug            String
  imagine         String?
  volumMl         Int
  unitati         Int
  pretLista       Int
  pretUnitar      Int
  garantieUnitara Int     @default(0)
  cantitate       Int
  total           Int
  ofertaId        String? @db.ObjectId
  ofertaNume      String?
}

type SchimbareStare {
  stare   StareComanda
  la      DateTime
  deCatre String?
  nota    String?
}

type PretNegociat {
  produsId String @db.ObjectId
  pret     Int
}

type IntervalLivrare {
  zile       Int[] // 1 = luni ... 7 = duminică
  deLa       String // "09:00", ora Chișinăului
  panaLa     String
  capacitate Int?
}

type Atribuire {
  sursa    String?
  mediu    String?
  campanie String?
}

// ---------- Enumerări ----------

enum TipProdus {
  SIMPLU
  PACHET
}

enum TipOferta {
  PROCENT
  SUMA_FIXA
  PRET_PACHET
  CUMPERI_X_PRIMESTI_Y
  LIVRARE_GRATUITA
}

enum StareComanda {
  NOUA
  CONFIRMATA
  IN_LIVRARE
  LIVRATA
  ANULATA
  RETURNATA
}

enum MetodaPlata {
  NUMERAR_LA_LIVRARE
  CARD_LA_LIVRARE
  TRANSFER
  CARD_ONLINE
  MIA
}

enum StarePlata {
  NEPLATITA
  IN_ASTEPTARE
  PLATITA
  RAMBURSATA
}

enum StareCerere {
  NOUA
  IN_LUCRU
  INCHISA
}

enum StarePublicare {
  CIORNA
  PUBLICAT
}

// ---------- Catalog ----------

model Categorie {
  id           String       @id @default(auto()) @map("_id") @db.ObjectId
  slug         String       @unique
  nume         String
  h1           String
  introducere  String
  textJos      String?
  intrebari    Intrebare[]
  imagine      Imagine?
  ordine       Int          @default(0)
  publicat     Boolean      @default(false)
  seo          Seo?
  ru           TraducereRu?
  esteTest     Boolean      @default(false)
  creatLa      DateTime     @default(now())
  actualizatLa DateTime     @updatedAt
  produse      Produs[]
}

model Produs {
  id                String              @id @default(auto()) @map("_id") @db.ObjectId
  slug              String              @unique
  sku               String              @unique
  tip               TipProdus           @default(SIMPLU)
  nume              String
  rezumat           String
  descriere         String
  categorieId       String              @db.ObjectId
  categorie         Categorie           @relation(fields: [categorieId], references: [id], onDelete: Restrict)
  familie           String? // aceeași apă la volume diferite = ProductGroup
  volumMl           Int // volumul unei sticle
  unitati           Int                 @default(1) // sticle în bax
  carbogazoasa      Boolean             @default(false)
  pret              Int // bani
  garantie          Int                 @default(0) // ambalaj returnabil, bani
  stoc              Int                 @default(0) // neutilizat la tip PACHET
  pragStocMic       Int                 @default(0)
  componente        ComponentaPachet[] // doar la tip PACHET
  reduceriCantitate ReducereCantitate[]
  imagini           Imagine[]
  model3d           String? // cheia modelului din Task 06
  compozitie        Compozitie?
  producator        String?
  sursaApei         String?
  intrebari         Intrebare[]
  asociateIds       String[]            @db.ObjectId
  popular           Boolean             @default(false)
  ordine            Int                 @default(0)
  publicat          Boolean             @default(false)
  seo               Seo?
  ru                TraducereRu?
  esteTest          Boolean             @default(false)
  creatLa           DateTime            @default(now())
  actualizatLa      DateTime            @updatedAt

  @@index([publicat, categorieId, ordine])
  @@index([familie])
}

model IstoricPret {
  id       String    @id @default(auto()) @map("_id") @db.ObjectId
  produsId String    @db.ObjectId
  pret     Int
  deLa     DateTime  @default(now())
  panaLa   DateTime?

  @@index([produsId, deLa(sort: Desc)])
}

model Oferta {
  id           String       @id @default(auto()) @map("_id") @db.ObjectId
  slug         String       @unique
  tip          TipOferta
  nume         String
  rezumat      String
  continut     String
  conditii     String
  valoare      Int // procent, bani sau 0, după tip
  cumperi      Int?
  primesti     Int?
  produseIds   String[]     @db.ObjectId
  incepeLa     DateTime
  seTerminaLa  DateTime?
  recurenta    Boolean      @default(false)
  retrasaLa    DateTime?
  imagine      Imagine?
  ordine       Int          @default(0)
  publicat     Boolean      @default(false)
  seo          Seo?
  ru           TraducereRu?
  esteTest     Boolean      @default(false)
  creatLa      DateTime     @default(now())
  actualizatLa DateTime     @updatedAt

  @@index([publicat, incepeLa, seTerminaLa])
  @@index([produseIds])
}

model Banner {
  id             String       @id @default(auto()) @map("_id") @db.ObjectId
  pozitie        String // "acasa-principal", "produse-sus"
  titlu          String
  text           String?
  buton          String
  catre          String // cale internă
  ofertaId       String?      @db.ObjectId
  imagineDesktop Imagine
  imagineMobil   Imagine
  incepeLa       DateTime
  seTerminaLa    DateTime?
  ordine         Int          @default(0)
  publicat       Boolean      @default(false)
  ru             TraducereRu?
  esteTest       Boolean      @default(false)
  actualizatLa   DateTime     @updatedAt

  @@index([pozitie, publicat, incepeLa])
}

// ---------- Clienți și vânzare ----------

model Client {
  id               String    @id @default(auto()) @map("_id") @db.ObjectId
  telefon          String    @unique // format E.164: +373...
  email            String? // unicitatea: index parțial, vezi 4.4
  nume             String
  utilizatorId     String?   @db.ObjectId
  companieId       String?   @db.ObjectId
  adrese           Adresa[]
  acordMarketing   Boolean   @default(false)
  acordMarketingLa DateTime?
  esteTest         Boolean   @default(false)
  creatLa          DateTime  @default(now())
  actualizatLa     DateTime  @updatedAt

  @@index([email])
  @@index([companieId])
}

model Companie {
  id               String         @id @default(auto()) @map("_id") @db.ObjectId
  denumire         String
  idno             String         @unique
  codTva           String?
  adresaJuridica   String?
  reducereProcent  Int            @default(0)
  preturiNegociate PretNegociat[]
  contractNr       String?
  termenPlataZile  Int            @default(0)
  esteTest         Boolean        @default(false)
  creatLa          DateTime       @default(now())
  actualizatLa     DateTime       @updatedAt
}

model Comanda {
  id               String           @id @default(auto()) @map("_id") @db.ObjectId
  numar            Int              @unique
  cheiePublica     String           @unique // aleatorie, pentru pagina de confirmare
  cheieIdempotenta String           @unique
  stare            StareComanda     @default(NOUA)
  istoric          SchimbareStare[]
  linii            LinieComanda[]
  subtotal         Int
  reducere         Int              @default(0)
  costLivrare      Int
  garantii         Int              @default(0)
  total            Int
  clientId         String?          @db.ObjectId
  nume             String
  telefon          String
  email            String?
  firma            DateFirma?
  adresa           Adresa
  zonaId           String           @db.ObjectId
  zonaNume         String
  livrareData      DateTime
  livrareInterval  String
  metodaPlata      MetodaPlata
  starePlata       StarePlata       @default(NEPLATITA)
  referintaPlata   String?
  observatii       String?
  atribuire        Atribuire?
  limba            String           @default("ro")
  esteTest         Boolean          @default(false)
  creatLa          DateTime         @default(now())
  actualizatLa     DateTime         @updatedAt

  @@index([stare, creatLa(sort: Desc)])
  @@index([clientId, creatLa(sort: Desc)])
  @@index([telefon])
  @@index([livrareData, zonaId])
}

model Contor {
  id      String @id @map("_id")
  valoare Int
}

model ZonaLivrare {
  id            String            @id @default(auto()) @map("_id") @db.ObjectId
  nume          String            @unique
  localitati    String[]
  cost          Int
  pragGratuit   Int?
  comandaMinima Int               @default(0)
  termen        String
  intervale     IntervalLivrare[]
  implicita     Boolean           @default(false)
  activa        Boolean           @default(true)
  ordine        Int               @default(0)
  esteTest      Boolean           @default(false)
  actualizatLa  DateTime          @updatedAt
}

model CerereOferta {
  id       String      @id @default(auto()) @map("_id") @db.ObjectId
  companie String
  idno     String?
  persoana String
  telefon  String
  email    String?
  angajati Int?
  mesaj    String?
  stare    StareCerere @default(NOUA)
  esteTest Boolean     @default(false)
  creatLa  DateTime    @default(now())

  @@index([stare, creatLa(sort: Desc)])
}

model MesajContact {
  id       String      @id @default(auto()) @map("_id") @db.ObjectId
  nume     String
  contact  String
  mesaj    String
  stare    StareCerere @default(NOUA)
  esteTest Boolean     @default(false)
  creatLa  DateTime    @default(now())

  @@index([stare, creatLa(sort: Desc)])
}

type LinieRetur {
  produsId  String @db.ObjectId
  nume      String
  cantitate Int
}

model CerereRetur {
  id           String       @id @default(auto()) @map("_id") @db.ObjectId
  comandaNumar Int // scris de client
  comandaId    String?      @db.ObjectId // completat dacă numărul și telefonul se potrivesc
  nume         String
  telefon      String
  email        String?
  linii        LinieRetur[]
  motiv        String
  imagini      Imagine[] // produs deteriorat
  stare        StareCerere  @default(NOUA)
  esteTest     Boolean      @default(false)
  creatLa      DateTime     @default(now())

  @@index([stare, creatLa(sort: Desc)])
  @@index([comandaId])
}

type LinieCos {
  produsId  String @db.ObjectId
  cantitate Int
}

model CosSalvat {
  id            String     @id @default(auto()) @map("_id") @db.ObjectId
  cheie         String     @unique // aleatorie, pentru linkul de revenire
  email         String
  acordLa       DateTime
  acordText     String // formularea acceptată de client
  linii         LinieCos[]
  limba         String     @default("ro")
  emailTrimisLa DateTime?
  comandaId     String?    @db.ObjectId // completat când coșul devine comandă
  dezabonatLa   DateTime?
  expiraLa      DateTime // ștergere automată, vezi 4.4
  esteTest      Boolean    @default(false)
  creatLa       DateTime   @default(now())
  actualizatLa  DateTime   @updatedAt

  @@index([email])
  @@index([emailTrimisLa, comandaId, actualizatLa])
}

model Recenzie {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  produsId  String   @db.ObjectId
  comandaId String   @db.ObjectId
  autor     String
  nota      Int
  text      String
  aprobata  Boolean  @default(false)
  esteTest  Boolean  @default(false)
  creatLa   DateTime @default(now())

  @@unique([comandaId, produsId])
  @@index([produsId, aprobata])
}

// ---------- Conținut ----------

model Autor {
  id        String    @id @default(auto()) @map("_id") @db.ObjectId
  slug      String    @unique
  nume      String
  functie   String?
  biografie String?
  imagine   Imagine?
  esteTest  Boolean   @default(false)
  articole  Articol[]
}

model CategorieBlog {
  id          String       @id @default(auto()) @map("_id") @db.ObjectId
  slug        String       @unique
  nume        String
  introducere String
  seo         Seo?
  ru          TraducereRu?
  esteTest    Boolean      @default(false)
  articole    Articol[]
}

model Articol {
  id           String         @id @default(auto()) @map("_id") @db.ObjectId
  slug         String         @unique
  titlu        String
  rezumat      String
  continut     String // Markdown
  imagine      Imagine?
  surse        String[]
  autorId      String         @db.ObjectId
  autor        Autor          @relation(fields: [autorId], references: [id], onDelete: Restrict)
  categorieId  String         @db.ObjectId
  categorie    CategorieBlog  @relation(fields: [categorieId], references: [id], onDelete: Restrict)
  produseIds   String[]       @db.ObjectId
  stare        StarePublicare @default(CIORNA)
  publicatLa   DateTime?
  seo          Seo?
  ru           TraducereRu?
  esteTest     Boolean        @default(false)
  creatLa      DateTime       @default(now())
  actualizatLa DateTime       @updatedAt

  @@index([stare, publicatLa(sort: Desc)])
  @@index([categorieId, stare, publicatLa(sort: Desc)])
}

model PaginaStatica {
  id           String       @id @default(auto()) @map("_id") @db.ObjectId
  slug         String       @unique
  titlu        String
  continut     String
  intrebari    Intrebare[]
  seo          Seo?
  ru           TraducereRu?
  esteTest     Boolean      @default(false)
  actualizatLa DateTime     @updatedAt
}

model Redirect {
  id      String   @id @default(auto()) @map("_id") @db.ObjectId
  deLa    String   @unique // cale fără limbă, litere mici, fără slash final
  catre   String
  automat Boolean  @default(true)
  creatLa DateTime @default(now())

  @@index([catre])
}

model Setari {
  id                  String   @id @map("_id")
  litriPePersoanaPeZi Float?
  sursaConsum         String? // ipoteza afișată la calculator
  actualizatLa        DateTime @updatedAt
}

model Jurnal {
  id           String   @id @default(auto()) @map("_id") @db.ObjectId
  utilizatorId String   @db.ObjectId
  actiune      String
  model        String
  documentId   String
  detalii      Json?
  la           DateTime @default(now())

  @@index([model, documentId, la(sort: Desc)])
}
```
