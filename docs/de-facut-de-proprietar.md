# De făcut de proprietar

Lista cu ce poți oferi numai tu. Construcția continuă și fără aceste date: până la completare, site-ul folosește valori marcate `[DE COMPLETAT]` sau date de test. Lansarea nu este posibilă cât timp lipsesc cele marcate „înainte de lansare”.

## Urgent

- [ ] **Verifică domeniile.** Pe 27 decembrie 2026, nici `apapotabila.md`, nici `aquatodoor.md` nu existau în zona DNS `.md`. Fie nu sunt înregistrate, fie nu sunt activate. Dacă nu le ai, înregistrează-le cât mai repede. Dacă le ai, verifică la registrator de ce nu sunt active.
- [ ] **Buletinul de analiză a apei.** Fără el nu putem publica tabelul de compoziție și nicio afirmație despre calitate.
- [ ] **Lista reală de produse**, cu prețuri.

Pașii de lansare și ce e deja verificat: `docs/lansare.md`.

- [ ] Hotărăște unde stă site-ul la lansare (Vercel sau server propriu). Imaginile încărcate din panou nu merg pe Vercel: adaptorul Cloudflare R2 nu este încă scris (`docs/lansare.md`, secțiunea 2)
- [ ] Depozitul GitHub este public: confirmă că așa vrei

## Date despre firmă (înainte de lansare)

Se completează într-un singur fișier, `config/site.ts`. Ce nu se aplică (de exemplu codul TVA sau Viber) rămâne șir gol: `""`. `npm run check:launch` arată ce mai lipsește.

- [x] Numele comercial al brandului: AquaToDoor
- [ ] Eticheta reală a produselor. În imagini e una desenată cu sigla ta, volumul, „apă potabilă” și adresa site-ului; trimite-o pe cea tipărită, dacă arată altfel
- [ ] Denumirea juridică, IDNO, adresa juridică
- [ ] Codul TVA, dacă firma e plătitoare
- [ ] Telefon și email pentru clienți
- [ ] Programul de lucru
- [ ] Adresa punctului de lucru, dacă primește clienți
- [ ] Rețele sociale, Viber, Telegram, WhatsApp, dacă există. Se scriu ca legături (`https://wa.me/373…`, `https://t.me/nume`, `viber://chat?number=%2B373…`); un număr simplu nu apare pe site
- [ ] Pentru harta de pe `/contact`: `coordonate` în `config/site.ts`, ca "47.0245, 28.8323" (în Google Maps, clic dreapta pe loc). Fără adresa punctului de lucru, secțiunea „Unde ne găsești” nu apare; fără coordonate, apare adresa fără hartă. Harta e de la OpenStreetMap și se încarcă numai la clic: de trecut în politica de cookies și confidențialitate (Task 20)
- [ ] Mesajele din pagina de contact vin în panou, la „Mesaje”, și ca notificare (email și Telegram, cu numele, telefonul sau emailul și textul): intră în politica de confidențialitate (Task 20). Confirmă că răspunzi la ele
- [x] Logo: redesenat ca vector după imaginea trimisă (`config/sigla.ts`). Dacă ai fișierul original (SVG, AI sau PDF), trimite-l

## Produse (înainte de lansare)

Pentru fiecare produs:

- [ ] nume, volumul unei sticle, câte sticle sunt în pachet
- [ ] preț în lei, stoc
- [ ] producător, sursa apei, plată sau carbogazoasă
- [ ] compoziția minerală, cu numărul și data buletinului
- [ ] fotografii reale, conform regulilor din Task 05 (fond deschis uniform, 4:5, aceeași lumină și același unghi). Până atunci site-ul arată randări 3D, care nu sunt produsele tale
- [ ] categoria: 9 litri, sticle mici sau pachete
- [ ] aceeași apă în mai multe volume: scrie în panou același nume la „Familie” (apare pe pagină ca „alte mărimi” și în datele pentru Google)

Și în general:

- [ ] Există garanție pentru ambalajul returnabil? Cât?
- [ ] Există reduceri la cantitate? De la câte bucăți?
- [ ] Certificatele și autorizațiile reale, scanate

## Livrare și plată (înainte de lansare)

- [ ] Condițiile de retur: în câte zile, cine plătește transportul, cum se predă produsul. Fără ele nu le afișăm și nu le trimitem la Google

- [ ] Localitățile și sectoarele în care livrezi
- [ ] Costul livrării și suma de la care e gratuită, pe zonă
- [ ] Termenul, zilele și intervalele orare
- [ ] Comanda minimă, dacă există
- [ ] Metodele de plată acceptate: numerar, card la curier, transfer
- [ ] Plata online cu cardul sau MIA: contractul cu banca. Nu blochează lansarea

## Comanda și notificările (înainte de lansare)

Fără chei, mesajele nu pleacă nicăieri: în dezvoltare se scriu în fișiere, în producție se notează o eroare în jurnalul serverului. Comanda rămâne în panou.

- [ ] Email: cont Resend, domeniul verificat, apoi `RESEND_API_KEY`, `EMAIL_EXPEDITOR` și `EMAIL_NOTIFICARI` (adresa la care afli de comenzi). Apoi reconstruiește site-ul: fără ele, pagina de comandă nu promite confirmare pe email
- [ ] Telegram: un bot creat la @BotFather, apoi `TELEGRAM_BOT_TOKEN` și `TELEGRAM_CHAT_ID`. Mesajul conține numele, telefonul și localitatea clientului: intră în politica de confidențialitate (Task 20)
- [ ] După punerea cheilor, o comandă de probă: trimiterea reală prin Resend și Telegram nu a fost verificată
- [ ] Plata: acum sunt numai numerar la livrare și, pentru firme, transfer. Spune dacă curierul are terminal (card la livrare)
- [ ] Confirmă limitele: 200 de bucăți pe o comandă online, 3 comenzi neconfirmate pe același număr, 8 zile de livrare afișate
- [ ] Sărbătorile și zilele libere: nu există un calendar, deci se oferă și 1 ianuarie dacă zona livrează în ziua aceea
- [ ] Verifică zilnic comenzile „Noi”: stocul se rezervă la trimitere, iar o comandă falsă îl ține blocat până o anulezi
- [ ] Dacă apar comenzi false în număr mare: un control anti-robot (de exemplu Cloudflare Turnstile, cont gratuit)

## Căutare și distribuire (SEO)

- [ ] **Confirmă localitățile de livrare.** Cât timp nu le știm, titlurile și descrierile spun „în Moldova”, nu „în Chișinău”. După confirmare, orașul intră în titluri, unde se caută cel mai des („livrare apă Chișinău”)
- [x] Numele brandului: apare în titluri, imagini de distribuire și manifest
- [ ] Texte proprii pentru categorii (introducere, titlu și descriere în panou). Cele compuse automat sunt corecte, dar generale
- [ ] **Citește textele celor trei categorii** (introducere, textul de sub grilă și întrebările). Sunt scrise în cod (`dictionare/ro.ts`, `texteCategorii`) și apar cât timp panoul nu are altele. Spun că **confirmăm comanda telefonic** și că **plata se face la livrare**, ca restul site-ului: confirmă că așa lucrezi. O categorie nouă din panou are nevoie de texte proprii
- [ ] Opțional: titlul și descrierea din Google pentru prima pagină, Produse, Oferte și Blog (panou, „Pagini”). Fără ele se folosesc textele din cod
- [ ] La lansare, pe server: `MEDIU="productie"`. Orice altă valoare ține tot site-ul în afara Google
- [ ] DNS și server (Task 24): ambele domenii, cu `www`, trimit spre aplicație și `http`, și `https`, cu antetele `Host` și `X-Forwarded-Proto` neschimbate; redirecturile le face aplicația, într-un singur salt. Certificate SSL pentru toate patru gazdele
- [ ] După lansare: Google Search Console și Bing Webmaster Tools, apoi trimiterea `https://apapotabila.md/sitemap.xml`
- [ ] Dacă ai un site sau adrese vechi care primesc vizite, trimite lista lor: se trec la redirecturi în panou

## Pagina de produs (înainte de lansare)

- [ ] Fiecare produs are nevoie de o descriere proprie: panoul refuză publicarea unei descrieri copiate de la alt produs (și dacă diferă doar cifrele)
- [ ] Mai multe fotografii la un produs apar ca galerie; întrebările și produsele asociate se aleg din panou
- [ ] Cererile „Comandă într-un click” vin ca notificare (dacă sunt puse cheile de mai jos) și se văd în panou, la „Mesaje”: comanda o treci tu, din „Comenzi”
- [ ] Costul livrării ajunge în datele pentru Google numai pentru zonele reale în care toate localitățile sunt „Chișinău” sau „Bălți”. Pentru alte localități spune lista și se adaugă codurile de regiune

## Prima pagină (înainte de lansare)

- [ ] **Confirmă ce promite pagina:** comanda se confirmă telefonic, plata se face la livrare, firmele primesc factură și pot cere ofertă. Dacă ceva nu e adevărat, se schimbă textul
- [ ] Bannerul ofertei principale, în panou, la „Bannere” (poziția de pe prima pagină): fotografie lată și fotografie de telefon, cu loc liber în stânga. Fără banner real, secțiunea nu apare
- [ ] Bifează „popular” la produsele pe care vrei să le scoți în față (secțiunea apare numai cu cele care nu sunt deja în comanda rapidă)
- [ ] Ipoteza calculatorului de consum, în panou, la „Setări”: litri de persoană pe zi și sursa cifrei. Fără ea, calculatorul pornește de la 1,5 L, iar vizitatorul poate alege 1, 1,5 sau 2
- [ ] „Ce apă primești” apare după ce un produs are compoziția cu numărul și data buletinului. Pentru certificate și autorizații nu există încă un câmp în panou: trimite scanările și se adaugă
- [ ] Întrebările frecvente proprii, în panou, la pagina `intrebari-frecvente`. Fără ele se afișează cinci întrebări scrise din datele de livrare
- [ ] Recenziile apar numai dacă sunt reale și aprobate; deocamdată nu se pot adăuga din site

## Pentru companii (înainte de lansare)

- [ ] **Confirmă ce promite pagina `/pentru-companii`:** factură pe firmă, plată la livrare sau prin transfer, contract la cerere (condițiile și termenul de plată se stabilesc în ofertă), telefon după fiecare cerere, ziua și intervalul alese cu până la 60 de zile înainte
- [ ] Confirmă ce comandă fiecare fel de loc (birouri, restaurante, hoteluri, grădinițe, săli de sport): textele sunt în `dictionare/ro.ts`, la `firme.locuri`. Pentru grădinițe: ce acte despre apă poți pune la dispoziție
- [ ] Calculatorul pornește de la 1 litru de angajat pe zi de lucru (vizitatorul poate alege 0,5-2). Este o ipoteză, nu o cifră verificată
- [ ] Reducerile la volum apar pe pagină numai dacă produsele au reduceri la cantitate în panou
- [ ] Cererile vin în panou, la „Cereri de la firme”, și ca notificare (cheile de mai sus). Telegram primește numele firmei, persoana de contact și telefonul: intră în politica de confidențialitate (Task 20), împreună cu cât timp se păstrează cererile
- [ ] Logo-uri de clienți: pagina nu are; trimite-le numai pe cele pentru care ai acordul scris

## Panoul de administrare (înainte de lansare)

Local merge deja, cu date de test: `npm run dev`, apoi http://localhost:3000/panou. Conturile de test sunt în `.date-locale/cont-de-test.txt`. Sunt refuzate în producție.

- [ ] Creează-ți contul real: `npm run panou:admin -- adresa@ta.md "Numele tău"`. La prima intrare configurezi codul dintr-o aplicație de autentificare de pe telefon
- [ ] Creează conturi separate pentru cine mai lucrează (editor sau operator), din panou
- [ ] Șterge datele de test și conturile de test (`npm run check:launch` arată ce a mai rămas)
- [ ] Zonele de livrare reale, în panou: fără o zonă activă nu se poate înregistra nicio comandă

## Securitate și copii de rezervă (după Task 23)

- [ ] Copii de rezervă: `npm run db:backup` le scrie local, cu date personale în ele. Hotărăște unde se păstrează, cât timp și cine le face zilnic (la lansare se poate programa pe server). Refacerea, într-o bază goală: `npm run db:backup -- --restaureaza <dosar>`. Imaginile încărcate se copiază separat (R2 sau dosarul `DOSAR_IMAGINI`)
- [ ] Limitele de cereri (comenzi, formulare, intrarea în panou) stau în memoria serverului: pe un singur server merg, pe Vercel fiecare instanță numără separat. Dacă rămâi pe Vercel, limita trebuie mutată în bază sau pusă în fața site-ului (Cloudflare, Vercel Firewall)
- [ ] Formularele nu au CAPTCHA. Comenzile false pot bloca stocul până le anulezi din panou. Dacă apar, se adaugă Cloudflare Turnstile (cont gratuit și două chei)
- [ ] După o schimbare la `RESEND_API_KEY` sau `EMAIL_EXPEDITOR` se reface build-ul: textul de sub câmpul Email se scrie atunci

## Conturi de creat

Creează-le pe emailul firmei, nu pe unul personal. Nu trimite parolele sau cheile în conversație: le pui în fișierul de configurare de pe server, după instrucțiunile din Task 24.

| Cont | La ce folosește | Cost estimat | Când |
|---|---|---|---|
| MongoDB Atlas | baza de date | gratuit la test, 8-30 $ pe lună în producție | înainte de lansare |
| Hetzner Cloud | serverul | circa 20-24 € pe lună, cu copii de rezervă; mai mult dacă planul CPX22 nu e disponibil | înainte de lansare |
| Cloudflare | DNS și imagini | gratuit până la 10 GB | înainte de lansare |
| Resend | emailuri către clienți | gratuit până la 100 pe zi | înainte de lansare |
| Telegram, un bot | notificări de comandă pentru tine | gratuit | Task 15 |
| Google Analytics și Search Console | trafic și căutări | gratuit | Task 22 |
| Google Business Profile | apariția pe hartă | gratuit | după lansare |

## Decizii luate în locul tău

Se aplică varianta recomandată. Spune dacă vrei altfel; schimbarea e ieftină acum și mai scumpă după lansare.

| Decizie | Varianta aplicată | Alternativa |
|---|---|---|
| Găzduire | server propriu Hetzner, fără Docker. Cineva trebuie să se ocupe de el | Vercel Pro, 20 $ pe lună plus consum, fără administrare de server |
| Baza de date | MongoDB Atlas Flex, cu o copie pe zi | M10, de la circa 57 $ pe lună, cu restaurare la orice moment |
| Stoc pe site | „În stoc” sau „Epuizat”, fără numărul de bucăți | număr exact |
| Drepturi în panou | administrator, editor, operator; numai administratorul schimbă prețurile, publică, programează sau retrage o ofertă și stabilește felul, volumul și numărul de sticle ale unui produs | alte drepturi |
| Adresele în rusă | aceleași ca în română, cu `/ru` în față | adrese separate |
| Culorile | 14 culori de bază în `config/theme.ts`: albastru, turcoaz, portocaliu, verde, albastru adânc, spumă, piatră, nisip, suprafețe, text și trei culori de stare | alte valori, schimbate în același fișier |
| Direcția vizuală și fonturile | fotografie realistă luminoasă (apă, piatră, dimineață), interfață sobră; Literata la titluri, Manrope la text (`docs/design.md`) | altă direcție sau fonturile din manualul tău de brand |
| Intrarea în panou | parolă și cod din aplicație, obligatoriu pentru orice cont real | numai parolă (nerecomandat) |
| Reduceri suprapuse | nu se adună: pentru fiecare produs se aplică cea mai bună | se adună |
| Cât de devreme se programează o livrare | cu cel mult 60 de zile înainte | alt număr de zile |
| Comandă anulată sau returnată | la anulare stocul revine singur; la retur îl corectezi tu, după ce verifici marfa | stocul revine și la retur |
| Imaginile încărcate | până există Cloudflare R2, stau pe discul calculatorului sau serverului | |
| Iconița și imaginea de distribuire | iconița este semnul din siglă; la distribuire, sigla, fotografia produsului sau a ofertei lângă titlu, iar pe paginile fără fotografie scena de sus | din panou poți pune o imagine proprie pentru fiecare pagină |

## Livrare și returnare (înainte de lansare)

- [ ] Jurist: textul despre revocare de pe `/livrare-si-returnare` este un proiect (Codul civil art. 1054-1065, citit în redacția consolidată de pe ilege.md, neoficială; legis.md nu a putut fi citit automat). De confirmat pe legis.md, inclusiv modificările anunțate de la 01.01.2027 și 23.01.2027 (LP 187/2025, LP 76/2026, LP 231/2026). După confirmare se scoate mențiunea „Proiect” de pe pagină
- [ ] Jurist: art. 1018 alin. (2) lit. j) scoate de la regulile contractului la distanță alimentele și băuturile livrate de profesionist în curse frecvente sau periodice. Se aplică livrărilor tale? Pagina presupune că dreptul de revocare există
- [ ] Jurist: formularul standard de revocare din anexa nr. 6 la Legea nr. 1125/2002 trebuie dat clientului (art. 1015); site-ul are un formular propriu, nu reproduce anexa
- [ ] Cine plătește trimiterea înapoi la revocare? Pagina spune că o plătește clientul (regula din lege); dacă preiei tu produsele gratuit, spune
- [ ] Ce se întâmplă dacă nimeni nu primește comanda (altă zi, taxă, anulare). Pagina cere doar anunț din timp
- [ ] Ambalaj returnabil: cum se predă ambalajul gol și când se dă garanția înapoi
- [ ] Denumirea juridică și adresa apar lângă formular numai după ce sunt completate; legea le cere în informarea despre revocare
- [ ] În producție, Resend trebuie configurat: fără el nu pleacă confirmarea de primire a cererii de retur, pe care legea o cere (art. 1062)
- [ ] Datele structurate despre retur nu se trimit până când politica nu e confirmată

## Documente legale și acord (înainte de lansare)

Textele sunt în `dictionare/legal.ts`, proiecte. După confirmare se schimbă `proiect` și `versiune`.

- [ ] Datele operatorului din `config/site.ts` (denumire, IDNO, adresă, cod TVA, telefon, email): paginile le arată acum ca „urmează să fie completat”
- [ ] Jurist: momentul încheierii contractului (textul spune: la confirmarea telefonică); temeiurile din politica de confidențialitate; transferul în alte state (art. 44-49 din Legea 195/2024); art. 1018 alin. (2) lit. j) Cod civil (livrări în curse periodice)
- [ ] Jurist: verifică pe legis.md trimiterile la Legea 284/2004, Legea 105/2003 și Legea 72/2025 (legis.md nu poate fi citit automat). Legea 157/2014 privește numai serviciile financiare la distanță și nu e citată
- [ ] Contracte de prelucrare a datelor cu furnizorii (găzduire, bază de date, Resend; Telegram nu oferă unul obișnuit: decide dacă mesajele rămân cu nume, telefon și text). Spune ce găzduire folosești, ca să fie numită în politică
- [ ] Cât păstrezi mesajele, cererile de ofertă și de retur și comenzile: politica dă criterii, nu termene, iar site-ul nu șterge nimic automat
- [ ] Trebuie numit un responsabil cu protecția datelor sau notificat Centrul? De întrebat juristul
- [ ] La pornirea unui instrument de marketing: cookie-urile lui în politica de cookies și `VERSIUNE_ACORD` mărită (`lib/consimtamant.ts`)

## Verificări făcute de alți specialiști

- [ ] Jurist: confidențialitate, termeni, cookies, retur (după Task 20)
- [ ] Vorbitor nativ de rusă: `dictionare/ru.ts`, `dictionare/legal-ru.ts`, textele paginii de eroare (`dictionare/eroare.ts`) și emailul de confirmare. Sunt traduceri nerevăzute și deja publicate la `/ru`. După revizie se pune `rusaRevizuita: true` în `config/site.ts`; până atunci `npm run check:launch` eșuează
- [ ] Traducerea datelor în panou („Traducere în rusă” la categorii, produse, oferte, bannere, articole, categorii de articole, întrebări de pagină; numele și termenul rusesc la zone). Ce nu e tradus și publicat nu apare la `/ru`, deci până atunci magazinul rusesc nu are produse. Categoriile se traduc primele
- [ ] Rămân în română și la `/ru`: imaginile de distribuire (Open Graph), pagina 404 generală, sursa ipotezei din calculator (ascunsă), recenziile (ascunse), emailul de confirmare a returului
- [ ] Contabil: cum se emite factura fiscală pentru comenzile firmelor

## Oferte și bannere (înainte de lansare)

- [ ] Ofertele reale, în panou, la „Oferte”: produsele, prețul sau reducerea, condițiile și perioada. Până atunci pagina `/oferte` arată oferta de test ori, fără oferte, o trimitere spre produse
- [ ] Fotografii de banner: una lată (aproximativ 2400 × 900) și una de telefon (4:3), cu loc liber pentru text
- [ ] Numai dacă site-ul stă pe Vercel: acolo nu rulează verificarea de la 30 de secunde. Trebuie un cron extern care cheamă `POST /api/sarcini/oferte` (cronul Vercel face numai GET, deci nu ajunge) cu `Authorization: Bearer <SECRET_INTERN>`; fără el, serverul se împrospătează cu întârziere, iar în browser oferta și bannerul dispar oricum la termen

## Blog (după Task 21)

- [ ] Autorul real al articolelor (nume, funcție, câteva rânduri, opțional foto), în panou la „Autori”. Sub „[DE COMPLETAT]” un articol nu se poate publica
- [ ] `npm run articole:ciorne` pune în panou cele trei ciorne și categoriile blogului, pe baza din `DATABASE_URL` (după adăugare: repornire sau `POST /api/invalideaza`). Citește-le, adaugă fotografii reale, apoi publică-le pe toate trei odată (au linkuri între ele)
- [ ] Verifică pe legis.md că HG 57/2019 nu a fost modificată sau abrogată (pragurile au fost confruntate cu o copie a anexelor de pe storage.mtender.gov.md, iar legis.md nu poate fi citit automat)
- [ ] După lansare: validarea cuvintelor cheie în Search Console și Keyword Planner (`docs/plan-continut.md`)

## Analiză și conversii (după Task 22)

- [ ] Google Analytics 4: creează proprietatea și fluxul web pentru `apapotabila.md`, pune ID-ul în `GA4_ID` și refă build-ul. Fără el nu se încarcă nimic
- [ ] În fluxul web, la „Măsurare îmbunătățită” > „Vizualizări de pagină”, debifează „Modificări ale paginii pe baza evenimentelor din istoricul browserului”: altfel vizitele se numără de două ori (site-ul le trimite singur, cu adresa curățată)
- [ ] În Analytics: păstrarea datelor la cel mult 14 luni, fără Google Signals; marchează `purchase` și `generate_lead` ca evenimente-cheie; acceptă termenii de prelucrare a datelor
- [ ] Verifică o comandă de probă în „DebugView” sau „În timp real” (testele folosesc un ID fals și nu trimit nimic la Google)
- [ ] Search Console: pune tokenul „etichetă HTML” în `GOOGLE_SITE_VERIFICATION` (sau verifică domeniul prin DNS), apoi trimite `sitemap.xml`
- [ ] Email de coș abandonat: nu este construit. Cere: cont Resend cu domeniu verificat (`RESEND_API_KEY`, `EMAIL_EXPEDITOR`), un planificator care rulează din oră în oră (pe Vercel, cron cu `CRON_SECRET`, pe plan care permite această frecvență), apoi în cod: bifă de acord separată și nebifată lângă email, salvarea coșului (`CosSalvat`), link de dezabonare, ștergere după termen și textul în politica de confidențialitate. Până atunci nu se cere acordul și nu se păstrează coșul
