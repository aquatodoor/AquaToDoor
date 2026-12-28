# De făcut de proprietar

Lista cu ce poți oferi numai tu. Construcția continuă și fără aceste date: până la completare, site-ul folosește valori marcate `[DE COMPLETAT]` sau date de test. Lansarea nu este posibilă cât timp lipsesc cele marcate „înainte de lansare”.

## Urgent

- [ ] **Verifică domeniile.** Pe 27 decembrie 2026, nici `apapotabila.md`, nici `aquatodoor.md` nu existau în zona DNS `.md`. Fie nu sunt înregistrate, fie nu sunt activate. Dacă nu le ai, înregistrează-le cât mai repede. Dacă le ai, verifică la registrator de ce nu sunt active.
- [ ] **Buletinul de analiză a apei.** Fără el nu putem publica tabelul de compoziție și nicio afirmație despre calitate.
- [ ] **Lista reală de produse**, cu prețuri.

## Date despre firmă (înainte de lansare)

Se completează într-un singur fișier, `config/site.ts`. Ce nu se aplică (de exemplu codul TVA sau Viber) rămâne șir gol: `""`. `npm run check:launch` arată ce mai lipsește.

- [ ] Numele comercial al brandului
- [ ] Eticheta reală a produselor. În imagini e una neutră, numai cu volumul și „apă potabilă”
- [ ] Denumirea juridică, IDNO, adresa juridică
- [ ] Codul TVA, dacă firma e plătitoare
- [ ] Telefon și email pentru clienți
- [ ] Programul de lucru
- [ ] Adresa punctului de lucru, dacă primește clienți
- [ ] Rețele sociale, Viber, Telegram, WhatsApp, dacă există
- [ ] Logo, dacă există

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

## Căutare și distribuire (SEO)

- [ ] **Confirmă localitățile de livrare.** Cât timp nu le știm, titlurile și descrierile spun „în Moldova”, nu „în Chișinău”. După confirmare, orașul intră în titluri, unde se caută cel mai des („livrare apă Chișinău”)
- [ ] Numele brandului: se adaugă singur la titluri, imagini de distribuire și manifest
- [ ] Texte proprii pentru categorii (introducere, titlu și descriere în panou). Cele compuse automat sunt corecte, dar generale
- [ ] **Citește textele celor trei categorii** (introducere, textul de sub grilă și întrebările). Sunt scrise în cod (`dictionare/ro.ts`, `texteCategorii`) și apar cât timp panoul nu are altele. Spun că **confirmăm comanda telefonic** și că **plata se face la livrare**, ca restul site-ului: confirmă că așa lucrezi. O categorie nouă din panou are nevoie de texte proprii
- [ ] Opțional: titlul și descrierea din Google pentru prima pagină, Produse, Oferte și Blog (panou, „Pagini”). Fără ele se folosesc textele din cod
- [ ] La lansare, pe server: `MEDIU="productie"`. Orice altă valoare ține tot site-ul în afara Google
- [ ] DNS și server (Task 24): ambele domenii, cu `www`, trimit spre aplicație și `http`, și `https`, cu antetele `Host` și `X-Forwarded-Proto` neschimbate; redirecturile le face aplicația, într-un singur salt. Certificate SSL pentru toate patru gazdele
- [ ] După lansare: Google Search Console și Bing Webmaster Tools, apoi trimiterea `https://apapotabila.md/sitemap.xml`
- [ ] Dacă ai un site sau adrese vechi care primesc vizite, trimite lista lor: se trec la redirecturi în panou

## Prima pagină (înainte de lansare)

- [ ] **Confirmă ce promite pagina:** comanda se confirmă telefonic, plata se face la livrare, firmele primesc factură și pot cere ofertă. Dacă ceva nu e adevărat, se schimbă textul
- [ ] Bannerul ofertei principale, în panou, la „Bannere” (poziția de pe prima pagină): fotografie lată și fotografie de telefon, cu loc liber în stânga. Fără banner real, secțiunea nu apare
- [ ] Bifează „popular” la produsele pe care vrei să le scoți în față (secțiunea apare numai cu cele care nu sunt deja în comanda rapidă)
- [ ] Ipoteza calculatorului de consum, în panou, la „Setări”: litri de persoană pe zi și sursa cifrei. Fără ea, calculatorul pornește de la 1,5 L, iar vizitatorul poate alege 1, 1,5 sau 2
- [ ] „Ce apă primești” apare după ce un produs are compoziția cu numărul și data buletinului. Pentru certificate și autorizații nu există încă un câmp în panou: trimite scanările și se adaugă
- [ ] Întrebările frecvente proprii, în panou, la pagina `intrebari-frecvente`. Fără ele se afișează cinci întrebări scrise din datele de livrare
- [ ] Recenziile apar numai dacă sunt reale și aprobate; deocamdată nu se pot adăuga din site

## Panoul de administrare (înainte de lansare)

Local merge deja, cu date de test: `npm run dev`, apoi http://localhost:3000/panou. Conturile de test sunt în `.date-locale/cont-de-test.txt`. Sunt refuzate în producție.

- [ ] Creează-ți contul real: `npm run panou:admin -- adresa@ta.md "Numele tău"`. La prima intrare configurezi codul dintr-o aplicație de autentificare de pe telefon
- [ ] Creează conturi separate pentru cine mai lucrează (editor sau operator), din panou
- [ ] Șterge datele de test și conturile de test (`npm run check:launch` arată ce a mai rămas)
- [ ] Zonele de livrare reale, în panou: fără o zonă activă nu se poate înregistra nicio comandă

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
| Iconița și imaginea de distribuire | iconiță provizorie (inițiala „A” peste o linie); la distribuire, fotografia produsului sau a ofertei lângă titlu, iar pe paginile fără fotografie scena de sus | logoul tău, dacă există; din panou poți pune o imagine proprie pentru fiecare pagină |

## Verificări făcute de alți specialiști

- [ ] Jurist: confidențialitate, termeni, cookies, retur (după Task 20)
- [ ] Vorbitor nativ de rusă: traducerile (după Task 25)
- [ ] Contabil: cum se emite factura fiscală pentru comenzile firmelor
