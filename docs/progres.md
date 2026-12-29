# Progres

Ținut de coordonator (`/construieste`). Stări: `neînceput`, `în lucru`, `acceptat`, `blocat`.

Decizia proprietarului: fără commit-uri. Se execută toate task-urile, în ordine, fără aprobare între ele.

| Task | Stare | Runde | Note |
|---|---|---|---|
| 01 Plan și arhitectură (fără cod) | acceptat | 2 | Plan în docs/arhitectura.md. Sugestii rămase mai jos |
| 02 Fundația proiectului | acceptat | 2 | 152 teste trec. Rutele sunt schelet |
| 03 Sistemul central de culori | acceptat | 2 | 13 culori în config/theme.ts. 198 teste trec |
| 04 Tipografie, grilă, componente | acceptat | 4 | 207 teste trec. Direcția vizuală se schimbă la Task 05 |
| 05 Limbajul vizual realist | acceptat | 3 | 199 teste trec. Designul se vede la /design-system; prima pagină vine la Task 11 |
| 06 Elemente 3D | acceptat | 3 | 216 teste trec. Scena se vede la /design-system; netestată pe telefon real, Safari, Firefox |
| 07 Date și panou de administrare | acceptat | 3 | 247 teste trec. Netestat pe Atlas. Panoul la /panou |
| 08 Fundația SEO | acceptat | 2 | 265 teste trec; check:seo trece pe 21 de pagini. Netestat cu DNS și SSL reale |
| 09 Date structurate (JSON-LD) | acceptat | 3 | 275 teste trec. Rich Results Test de rulat după publicare |
| 10 Antet, subsol, navigație | acceptat | 2 | 298 teste trec. Runda 2 cu verificare ușoară |
| 11 Pagina principală | acceptat | 2 | Verificare ușoară. Coș minim în lib/cos |
| 12 Lista de produse și categoriile | acceptat | 1 | Verificare ușoară. Textele categoriilor completate |
| 13 Pagina de produs | acceptat | 2 | Verificare ușoară |
| 14 Oferte și bannere | acceptat | 2 | Verificare ușoară |
| 15 Coș și comandă | acceptat | 2 | Verificare completă |
| 16 Pentru companii | acceptat | 1 | Verificare completă |
| 17 Anulat (abonament) | anulat | 0 | Proprietarul nu vrea abonament |
| 18 Contact | acceptat | 1 | Verificare ușoară |
| 19 Livrare și returnare | acceptat | 1 | Verificare ușoară |
| 20 Pagini legale și consimțământ | acceptat | 1 | Verificare ușoară. Textele legale: de verificat de jurist |
| 21 Blog și plan de conținut | acceptat | 1 | Verificare ușoară |
| 22 Analiză și conversii | acceptat | 1 | Verificare ușoară. Email de coș abandonat neconstruit (cron, chei, acord) |
| 23 Performanță, accesibilitate, securitate | acceptat | 1 | Verificare completă. Ținte de viteză neatinse parțial, motive în note |
| 24 Testare și lansare | acceptat | 1 | Cod și documentație acceptate. Lista din docs/lansare.md rămâne blocată de datele proprietarului; lipsește adaptorul R2 |
| 25 Versiunea în rusă | acceptat | 2 | Verificare ușoară. Traducerile cer revizie nativă |
| 26 Anulat (lista de după lansare) | anulat | 0 | Proprietarul nu vrea documente în plus |

## De transmis la task-urile următoare

- Task 02: `.gitignore` exclude `.env*`, deci trebuie excepția `!.env.example` și excluderea `/.date-locale/`.
- Task 07: npm 12 blochează scripturile de instalare Prisma și MongoDB; comanda de aprobare e în `docs/arhitectura.md`, secțiunea 11.
- Task 07/08: un slug schimbat și apoi readus produce buclă în browser. Remediu probat: `Cache-Control: no-cache` pe redirecturile din Proxy și, prin `headers()` din `next.config.ts`, pe rutele cu slug.
- Task 07/08: panoul refuză redirecturi manuale spre sine, cicluri și plecarea de la o pagină publicată.
- Task 24: disponibilitatea serverelor Hetzner CPX22 și CPX32 se verifică din nou.
- Task 03 și următoarele: `npm test` cere `npm run dev` oprit. Un fișier nou în `public/`, o rută de metadata sau un prefix nou se trec în `config/rute.ts`. Un profil de cache cu `stale` sub 5 minute strică `next dev`.
- Task 14: un vizitator poate vedea o listă de oferte veche până la 5 minute (cache din browser); o ofertă expirată trebuie să dispară și în acest interval.
- Proprietarul a precizat: culorile pot fi mai multe de cinci; obligatoriu e doar să se schimbe dintr-un singur loc (`config/theme.ts`).
- Task 04: imaginea OG are spațiu dublu („Livrare  de apă”) din cauza fontului implicit; se reverifică cu fonturile reale.
- Clasele Tailwind se generează doar din `app/` și `componente/`; într-un dosar nou nu apar, fără eroare.
- O culoare nouă: în `config/theme.ts`, legată în `app/globals.css`, iar dacă poartă text și în `config/perechi.ts`.
- Task 04: `check:contrast` respinge greșit `text-nature` pe pictograme SVG; elementele grafice trebuie acceptate la pragul 3:1.
- Task 06: culorile din shadere se trimit prin uniforme, din `hex()` sau `culoriHex()`; scriptul nu detectează `vec3(...)`.
- Proprietarul nu vrea abonament. La începutul Task 05 se scot din cod și documente: pagina `/abonament`, linkul din antet, `/cont` (exista doar pentru abonament), textele, testele și modelele din arhitectură legate de ele.
- Proprietarul: prioritatea este designul și SEO; fără documente în plus, rapoarte scurte.
- Proprietarul, după ce a văzut componentele: nu îi plac frunzele; vrea design mai real și mai serios. Se aplică la Task 05 (PROMPT.md actualizat) și în toate paginile de după.
- Referința vizuală a proprietarului: d-ora.md (realism fotografic, sobrietate). La noi în variantă luminoasă, albastră; fără a copia imagini, texte sau identitate. Detalii în PROMPT.md, Task 05. Capturi de referință: scratchpad, folderul ref/.
- Task 21: ciornele au frontmatter și H1 în corp (șablonul nu dublează H1 și „Surse”). De adăugat în lista proprietarului: autor real, foto pe articol, verificarea HG 57/2019 în vigoare. Sursele legale și EFSA au fost doar parțial accesibile: de verificat la Task 21.
- Proprietarul a aprobat: la Task 06 o singură scenă animată, pe prima pagină; în rest randări statice. Task 25 (rusă) rămâne ultimul. Ulterior a cerut și peisaje cu munți, verdeață și izvor: trei scene (vale, izvor, lac), câte una activă; vezi docs/design.md, secțiunea 8.
- Task 08: `?v=` de la imaginile OG se calculează doar din temă, iar ele sunt `immutable`; de adăugat amprenta titlului și a fotografiei sau de renunțat la `immutable`.
- Task 06: în scena de sus, 2-3 arcuri ale stropului din stânga se opresc în bidon și mărite par tuburi de sticlă; de rupt în picături sau desprins.
- Task 14: la 768-1023 px cardul de ofertă stă pe o coloană și prețul cade sub o fotografie de 751 px.
- Task 23: CLS pe telefon la /design-system este 0,086, aproape de pragul 0,1; nu vine din 3D.
- Task 07 (mic, rămas din 06): la pornire stropul din fotografie se vede peste cel care cade (porneste.tsx ~199 pornește la 700 ms, topirea durează 2500 ms).
- Task 11: la 768 px stropul din dreapta e tăiat de margine și vârful stâng e la 7 px de text; la cădere, coroana din stânga ar trebui să se rupă în picături mai devreme.
- Task 13/14: pagina de produs arată prețul fără ofertă, deși comanda aplică oferta.
- Task 24: /api/invalideaza trebuie apelat după fiecare pornire (pas de deploy).
- Task 08: adresele sursă de redirect cu diacritice nu se potrivesc (destinațiile sunt reparate).
- Task 08: în .env.example, un comentariu: serverSelectionTimeoutMS=5000 e numai local; în producție rămâne valoarea implicită (cu 5 s o tranzacție pică la alegerea de primar).
- Task 09 (din verificarea 08): adrese inexistente unice ocupă permanent ~25 KB fiecare (use cache cu cheie aleasă de vizitator: getRedirect, getProdus); de reparat și măsurat.
- Task 12/13: un produs ascuns blochează salvarea unuia nou cu același nume, iar mesajul trimite la o adresă 404; mesajul să spună că pagina e ascunsă.
- Task 23: cererile cu sec-fetch-dest: empty spre sluguri inventate scriu pe disc (.next/server/route-cache, ~87 KB pe adresă; 2 GB la 23.000); de limitat.
- Task 13/19: datele structurate pentru livrare și retur se trimit la produs() abia când pagina le afișează.
- Task 18: conectează afacereLocala() pe /contact.
- Task 10: cheamă organizatie(site, { cuDateleFirmei: true }) pe prima pagină când subsolul arată datele firmei. Titlurile lungi folosesc clasa titlu-incape (docs/design.md).
- Task 23: pagina 404 la 1024x768 are CLS 0,118 pe rețea și procesor lente (schimbarea fontului).
- .verificare/t10/{copie,proba-gol,proba-plin} au node_modules ca joncțiune spre cel real: nu se șterg recursiv (joncțiunile se scot întâi).
- Mărunte de reparat la final (din 10): /cautare în testul fără JavaScript al barei de sus; săgeata „Produse” pare puțin desprinsă de cuvânt la 1440.
- Task 11: Erou este primul element întors de pagină (fragment), secțiunile de sub el își pun singure clasa cadru. Task 15: totalul coșului în locul lui COS_GOL (antet și BaraJos); toast-urile între 640 și 1024 px s-ar suprapune peste bara de jos.
- .verificare/t11/copie are node_modules ca joncțiune spre cel real: nu se șterge recursiv.
- Mărunte de la 11 pentru final: „Produse populare” dispare la un catalog mic (exclude comanda rapidă); bara de livrare gratuită din calculator ignoră coșul; coroana din stânga nu se rupe mai devreme (cere re-randare).
- Task 15: cantitatea din coș de limitat la stoc; /cos e încă schelet; coșul are deja lib/cos/ (curataLinii validează ce e salvat în browser).
- next.config.ts are allowedDevOrigins cu adresele din rețeaua locală, ca proprietarul să vadă site-ul de pe telefon.
- Task 13/14: căutarea și pagina de produs arată prețul fără ofertă.
- Task 23: limita de cereri ia adresa din primul x-forwarded-for, care se poate falsifica; cu limita globală, formularul poate fi blocat pentru toți.
- Task 23: pagina de produs și cardurile deschise arată prețul redus și după termen, până la reîncărcare; pe /produse la 360 px bannerul compact coboară produsele și jumătatea stângă a fotografiei e goală.
- Task 15: limită de 999 pe produs după adunarea liniilor în socotesteCos (o cerere falsificată cu 40 de linii x 999 dă RangeError în cauta, lib/preturi/calcul.ts); cererile „Comandă într-un click” nu trimit notificare; garanția de ambalaj în totalul coșului.
- Task 20: mesajul de pe Telegram conține nume, telefon și localitate; de trecut în politica de confidențialitate.
- Task 23: fără CAPTCHA, comenzi false pot bloca stocul; limitele sunt în memorie.
- Task 23: limita globală de 200 de comenzi numără și cererile refuzate; „Reducere la pachet” apare și la „cumperi X, primești Y”.
- Task 23/24: emailConfigurat() nu ține cont de MEDIU (cu chei reale și MEDIU=test pagina promite un email care nu pleacă); textul de sub câmpul Email se fixează la build; app/(panou)/actiuni.ts:30 scrie în jurnal obiectul de eroare întreg.
- De raportat la final (feedback Next.js): cu next start în Chromium, a doua navigare sau reîncărcare în aceeași filă lasă preîncărcările RSC neterminate (networkidle nu mai apare); cauza neinvestigată.
- Task 23: next dev jurnalizează implicit argumentele Server Functions (inclusiv date din formulare), numai local.
- Task 23: cererea de ofertă corectată (email, persoană, angajați) în 10 minute se pierde ca dublură, iar verificarea nu e atomică; costul orientativ din calculatorul firmelor ignoră „cumperi X, primești Y” peste 99 de bucăți; H1 pe trei rânduri la 1024 px pe /pentru-companii.
- Task 23: la cererile de retur, emailul corectat și retrimis în 10 minute se pierde ca dublură; ecranul promite confirmarea doar pe baza configurării; în tabelul de zone, la 1440, coloanele se rup pe două rânduri (componente/magazin/TabelZone.tsx).
- Task 23: banda de consimțământ acoperă la prima vedere „Continuă spre comandă” pe /cos la 768x1024 și „Adaugă în coș” din pagina de produs la 360x640; termenele de păstrare a datelor sunt vagi (jurist).
- Task 22: GA4 numai după useAcord("analiza"); domeniile în CSP, ștergerea cookie-urilor la retragere, VERSIUNE_ACORD mărit.
- Task 23: regula IMAGINE din lib/blog/markdown.ts acceptă //alt-domeniu (imagine externă, numai din panou); gol vizibil după „Blog” în firimituri.
- Task 23: filtrul de date personale din lib/analiza/adresa.ts nu prinde un telefon de 8 cifre fără prefix în utm_* și nici emailul codat de două ori.
- Task 23, ținte neatinse (mobil, simulat): acasă 79, articol 85 (ținta 90), LCP 3,6-4,3 s (ținta 2,5). Acasă: LCP e fotografia mare, TBT vine din pornirea scenei 3D (variază 71-88). Categorie: LCP e paragraful de introducere. Produs: fotografia principală. Articol de test: fotografia din subsol (lazy), de remăsurat cu un articol real. Cu throttling devtools: 93/98/97/95 și LCP 2,0-2,6 s.
- Task 24: fetchpriority="high" la fotografia principală de produs; test nestatornic teste/panou.spec.ts:184 (o dată 200 în loc de 308 după redenumire, jurnal .verificare/v23/teste.log); depozitul GitHub e public, de confirmat de proprietar.
- La final: docs/lansare.md secțiunea 4 pasul 3 nu amintește categoriile; check:seo ignoră linkurile absolute spre domeniul propriu.
- La final (rusă): 404 din /ru e în română; „леев” fără acord, de dat vorbitorului nativ.
