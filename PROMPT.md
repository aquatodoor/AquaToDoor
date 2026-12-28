# Magazin online de apă potabilă: prompt pe task-uri

Cum se folosește:
- **Automat:** scrie `/construieste`. Un agent execută task-ul, altul îl verifică și cere corecturi până e bine, apoi se trece la următorul. Progresul e în `docs/progres.md`.
- **Manual:** scrie `Citește PROMPT.md, respectă secțiunea „Reguli generale” și execută Task 01`, apoi ceri pe rând task-urile următoare.

---

## Date de completat de proprietar

Agentul nu inventează aceste date. Cât timp lipsesc, folosește valori marcate `[DE COMPLETAT]` într-un singur fișier de configurare și notează-le în `docs/de-facut-de-proprietar.md`. Comanda separată `npm run check:launch` eșuează cât timp mai există vreuna. `npm run build` nu depinde de ele.

- Numele comercial al brandului și denumirea juridică, IDNO, adresa, cod TVA
- Telefon, email, programul de lucru, rețele sociale
- Lista produselor: nume, volum, preț în MDL, stoc, poze reale, compoziție minerală din buletinul de analiză, producător, sursa apei
- Zonele de livrare, costul, pragul de livrare gratuită, intervalele orare
- Dacă există garanție pentru ambalaj returnabil
- Metodele de plată acceptate
- Certificatele și autorizațiile reale

---

## Reguli generale (valabile la fiecare task)

**Rolul tău.** Ești responsabil de un magazin online de apă potabilă din Republica Moldova, pentru persoane fizice și companii. Prioritățile proprietarului: design de top și SEO. Scopul lor este vânzarea, iar viteza face parte din SEO.

**Fără documente în plus.** Efortul merge în site. Creezi un document nou doar dacă task-ul îl cere, iar rapoartele sunt scurte.

**Stack existent.** Next.js 16.5.3 (App Router, `cacheComponents` și `partialPrefetching` activate), React 19, TypeScript, Tailwind CSS 4. Conform `AGENTS.md`, citește ghidul relevant din `node_modules/next/dist/docs/` înainte de a scrie cod. Nu te baza pe memorie pentru API-uri Next.js.

**Baza de date: MongoDB cu Prisma. Fără Docker.** Decizie luată de proprietar, nu se reevaluează.
- Prisma `6.19.x`, versiune fixată exact. Prisma 7 nu suportă MongoDB, iar în Prisma 8 suportul e Early Access, fără tranzacții. Nu actualiza versiunea majoră. Folosește documentația Prisma v6, nu pe cea curentă.
- Schema se aplică cu `prisma db push`. Prisma Migrate nu funcționează cu MongoDB.
- Tranzacțiile cer un replica set. MongoDB Atlas îl are deja. Local, `npm run db:dev` pornește un MongoDB cu un singur nod în mod replica set și date păstrate pe disc, prin `mongodb-memory-server`.
- Trecerea la Atlas înseamnă doar schimbarea `DATABASE_URL` în `.env.local`.
- Tipul `Decimal` nu există pentru MongoDB: toate sumele se păstrează ca numere întregi, în bani (1 leu = 100 bani).
- Tot accesul la date trece printr-un singur strat, pe server, ca o migrare viitoare să nu atingă paginile.

**Domenii.**
- `apapotabila.md` este domeniul principal. Tot conținutul indexabil trăiește aici.
- `aquatodoor.md` redirecționează permanent (301/308) spre domeniul principal, pagină la pagină, păstrând calea și parametrii. La fel `www` și `http`.
- Domeniul principal este definit într-un singur loc în configurare.
- Nu publica același conținut pe ambele domenii.

**Limbă.** Româna este limba principală, fără prefix în URL. Arhitectura permite de la început rusa la `/ru`. Niciun text de interfață scris direct în componente: totul vine din dicționare sau din baza de date. Folosește diacritice corecte (ă, â, î, ș, ț cu virgulă dedesubt). URL-urile sunt fără diacritice.

**Adevăr.** Nu inventa recenzii, ratinguri, testimoniale, numere de clienți, certificate, parteneri, prețuri vechi, stocuri limitate sau cronometre false. Nu afirma că apa tratează sau previne boli. Orice afirmație despre compoziție sau sănătate trebuie să aibă o sursă reală.

**Interzis în design și texte.**
- Emoji, inclusiv în butoane, liste, emailuri și mesaje de eroare
- Gradienți violet, pete de culoare difuze, efect de sticlă mată pus peste tot, iconițe cu scântei
- Rânduri de trei carduri identice cu iconiță, titlu și o frază, folosite ca umplutură
- Formule goale de tipul „Descoperă”, „Ridică la alt nivel”, „Experiență de neuitat”, „Soluția perfectă”
- Lorem ipsum și poze de stoc cu oameni care zâmbesc la un pahar
- Temă închisă
- Frunze, orice decor vegetal și ilustrații vectoriale în stil desen animat, inclusiv sticle, pietre sau picături desenate plat

**Textele** sunt concrete: volum, preț, preț pe litru, când ajunge, cât costă livrarea.

**La finalul fiecărui task:**
1. `npm run lint` și `npm run build` trec fără erori.
2. Verifici vizual la 360, 768 și 1440 px lățime.
3. Raportezi pe scurt ce ai făcut, ce ai verificat, ce a rămas și ce decizii trebuie să iau eu.
4. Te oprești. Task-ul următor pornește doar după ce acesta a fost verificat și acceptat.

---

## Task 01: Plan și arhitectură (fără cod)

Citește documentația Next.js relevantă (caching cu `use cache`, metadata, proxy, internaționalizare, JSON-LD, imagini, fonturi). Scrie `docs/arhitectura.md` cu:

- structura de foldere;
- harta URL-urilor de mai jos, cu tipul de randare și regula de indexare pentru fiecare;
- schema de date pentru MongoDB cu Prisma: ce se stochează imbricat, ce ca referință, ce indexuri sunt necesare. O comandă păstrează copia prețului și a numelui produsului din momentul cumpărării;
- panoul de administrare propriu, în același proiect Next.js, peste Prisma, cu autentificare și roluri;
- unde se stochează imaginile încărcate din panou;
- hostingul recomandat, cu costuri aproximative;
- dezvoltarea locală, fără Docker, conform regulilor despre baza de date.

| URL | Pagină | Indexare |
|---|---|---|
| `/` | Acasă | da |
| `/produse` | Toate produsele | da |
| `/produse/apa-9-litri` | Categorie | da |
| `/produse/sticle-mici` | Categorie | da |
| `/produse/pachete` | Categorie | da |
| `/produs/[slug]` | Produs | da |
| `/oferte` | Toate ofertele și reducerile | da |
| `/oferte/[slug]` | O ofertă | da |
| `/pentru-companii` | Vânzare către firme | da |
| `/livrare-si-returnare` | Livrare și returnare | da |
| `/contact` | Contact | da |
| `/despre-noi` | Despre noi, sursa apei, analize | da |
| `/intrebari-frecvente` | Întrebări | da |
| `/blog`, `/blog/[slug]`, `/blog/categorie/[slug]` | Blog | da |
| `/politica-de-confidentialitate`, `/termeni-si-conditii`, `/politica-cookies` | Legale | da |
| `/cos`, `/comanda`, `/comanda/confirmare` | Proces de cumpărare | nu |

Reguli de URL:
- Categoriile și ofertele au pagini separate, cu adresă proprie, titlu, H1 și text unic.
- Sortarea și filtrele folosesc parametri (`?sortare=pret`), cu canonical spre pagina curată.
- Ofertele au sluguri fără an sau lună (`/oferte/pachet-birou`), ca să acumuleze autoritate.
- O ofertă expirată care revine rămâne online, cu starea actuală și alternative. Una retrasă definitiv primește 301 spre `/oferte` sau spre înlocuitor.
- Nu creezi pagini pe localități sau cartiere doar ca să prinzi cuvinte cheie.

**Gata când:** planul e scris și fiecare decizie deschisă are o variantă recomandată, cu motivul. În modul automat se aplică varianta recomandată.

## Task 02: Fundația proiectului

Curăță șablonul inițial (inclusiv tema întunecată, fonturile Geist, textele implicite). Creează structura aprobată, rutarea pe limbi, fișierul unic `config/site.ts` (brand, domeniu, contacte, date juridice), `.env.example`, validarea variabilelor de mediu, comanda `check:launch` și Playwright ca dependență de dezvoltare, pentru teste și capturi.

**Gata când:** toate rutele din tabel există ca schelet și o rută inexistentă returnează cod HTTP 404 real. Atenție: cu `cacheComponents`, un `notFound()` apelat după începerea streamingului păstrează codul 200. Verifică cu `curl -I`.

## Task 03: Sistemul central de culori

Un singur fișier, `config/theme.ts`, conține toate culorile de bază. Nu există o limită de cinci: adaugi câte cere un design bun (de exemplu fundal, suprafață, albastru adânc, spumă, piatră, succes, avertizare, eroare), fiecare cu un rol clar în nume și un comentariu. Punctul de plecare:

```ts
export const theme = {
  primary:   "#0B6FB8", // albastrul brandului, butoane secundare, linkuri
  secondary: "#35BFD6", // apă, accente vizuale, 3D
  nature:    "#4E9F6B", // natură, confirmări, disponibilitate
  accent:    "#FFB23E", // butoanele de cumpărare și ofertele
  ink:       "#0E2A47", // text
};
```

- Valorile sunt injectate ca variabile CSS în `:root` și mapate în `@theme` din Tailwind.
- Nuanțele repetitive (borduri, umbre, stări hover, gradienți) derivă din culorile de bază prin `color-mix()` în OKLab, ca fișierul să rămână scurt și ușor de schimbat. Fundalul este alb sau un albastru foarte deschis.
- Scena 3D, SVG-urile, imaginile Open Graph, `theme-color`, manifestul și emailurile citesc același fișier.
- Scrie un script care eșuează dacă găsește culori hex, `rgb()`, `hsl()` sau clase Tailwind din paleta implicită în afara `config/theme.ts`. Rulează-l în `lint`.
- Scrie un script care verifică contrastul WCAG AA pentru toate perechile text/fundal folosite.

**Gata când:** schimb valorile din `config/theme.ts` și se schimbă tot site-ul, inclusiv 3D și imaginile OG. Demonstrează cu o paletă de test, apoi revino la cea inițială.

## Task 04: Tipografie, grilă, componente

Direcția de design: **izvor de munte într-o zi senină**. Luminos, aerisit, precis, **realist și serios**, ca un brand de apă premium, nu ca o ilustrație. Natura se vede în materiale fotorealiste (apă, piatră udă, lumină prin apă, condens), nu în desene sau clișee.

- Fonturi cu suport pentru română și chirilică, încărcate prin `next/font`: `Literata` pentru titluri, `Manrope` pentru text și interfață.
- Scară tipografică fluidă cu `clamp()`, grilă de 12 coloane, spațiere pe multipli de 4 px.
- Compoziție editorială: asimetrie controlată, titluri mari, imagini care ies din grilă, separatoare în formă de linie de apă.
- Componente: buton, câmp, selector de cantitate, card de produs, card de ofertă, banner, etichetă de reducere, breadcrumb, acordeon, tabel de compoziție minerală, toast, sertar de coș.
- Toate stările: hover, focus vizibil, apăsat, dezactivat, încărcare, eroare, gol.
- Iconițe SVG dintr-un singur set, cu aceeași grosime a liniei.
- Pagina `/design-system`, cu `noindex`, care arată toate componentele.

**Gata când:** pagina de componente arată unitar pe mobil și desktop.

## Task 05: Limbajul vizual realist

Proprietarul a văzut componentele și vrea un design **mai real și mai serios**, fără frunze. Refă în acest sens și ce există din Task 04:

- Scoate frunzele peste tot (pagini, componente, imaginea Open Graph, `docs/design.md`).
- Înlocuiește desenele plate de sticle, baxuri și pietre cu **randări fotorealiste**: plastic transparent cu refracție și reflexii, apă în interior, condens, lumină de studio, umbre de contact. Modelele se construiesc în cod cu `three` și se randează o singură dată în imagini statice, refolosite apoi de Task 06 pentru scenele animate.
- Fotografii reale de apă, piatră și lumină sunt permise doar cu licență clară pentru uz comercial, notată în `docs/surse-imagini.md`. Fără oameni de stoc.
- **Nivel de referință: https://d-ora.md** (indicat de proprietar). Uită-te la el cu Playwright, desktop și mobil. Preia calitatea: scenă fotografică mare pe toată lățimea, produsul ca erou, apă care stropește, piatră udă, lumină cinematografică, reflexie, titlu serif scurt, mult aer, puține elemente. **Nu prelua** identitatea lui: fără temă închisă și auriu, fără imaginile, textele sau așezarea lui copiată. Noi facem varianta luminoasă: lumină de dimineață, albastru deschis, apă limpede.
- Randările statice se fac la calitate fotografică, de exemplu cu path tracing (`three-gpu-pathtracer`) ca pas separat de generare, nu în browserul vizitatorului.
- Sobru: mai puține ornamente, spațiu alb generos, linii de relief foarte discrete sau deloc, colțuri mai calme, butoane și carduri simple, tipografie sigură. Cursivul se folosește rar.
- Animațiile sunt scurte și discrete, doar pe `transform` și `opacity`, oprite la `prefers-reduced-motion`.
- Regulile foto pentru produse: fundal deschis uniform, aceeași lumină, același unghi, format 4:5, o poză cu sticla lângă un reper de mărime.

**Gata când:** pusă lângă d-ora.md, scena de sus are același nivel de realism și finisaj, nu mai există frunze sau desene plate, iar o captură a paginii pare fotografie de produs dintr-un magazin serios, nu ilustrație.

## Task 06: Elemente 3D

3D-ul este semnătura vizuală a site-ului, nu un ornament. Trebuie să arate ca o filmare de produs: apă credibilă, sticlă transparentă, lumină naturală de dimineață. Folosește `three` cu `@react-three/fiber` și `@react-three/drei`. Sticla, picăturile și pietrele se modelează în cod sau din resurse cu licență clară, notată în `docs/`.

**O singură scenă animată, pe prima pagină** (decizia proprietarului). Restul site-ului folosește randările statice din Task 05.

**Scena izvorului:** bidonul de 9 L stă pe piatră udă, în apă puțin adâncă. Refracție, condens, unde care răspund discret la cursor sau atingere, stropi. Pornește din randarea statică a aceleiași scene, fără să se vadă trecerea. Dacă varianta animată arată mai puțin real decât randarea statică pe un dispozitiv, se afișează randarea.

Paginile legale, coșul și comanda rămân fără 3D, ca să nu distragă.

Cât timp nu există fotografii reale, produsele de test folosesc randări statice ale acestor modele, marcate ca provizorii. La lansare se înlocuiesc.

Condiții de performanță, obligatorii:
- Titlul, textul și butonul sunt HTML randat pe server și nu așteaptă 3D-ul.
- Codul 3D se încarcă separat, după conținutul principal și doar când scena e aproape de ecran.
- Până atunci și pe dispozitive slabe, cu economisire de date, fără WebGL sau cu mișcare redusă se afișează o randare statică a aceleiași scene, cu aceleași dimensiuni, fără salt de layout. Trebuie să arate bine și singură.
- Cel mult o scenă activă pe ecran. Randarea se oprește când scena nu e vizibilă.
- Calitatea (rezoluție, refracție, particule) se adaptează la dispozitiv.
- JavaScript 3D sub 300 KB gzip, fiecare model sub 500 KB, compresie Draco sau Meshopt.
- Un parametru disponibil doar în dezvoltare și testare forțează scena sau varianta statică, ca să poată fi verificate ambele.
- Culorile vin din `config/theme.ts`.

**Gata când:** scena apare în `/design-system`, atât animată, cât și statică, iar capturile ei arată ca un produs real, nu ca o demonstrație tehnică. Titlul și butonul sunt vizibile înainte să se încarce 3D-ul.

## Task 07: Date și panou de administrare

Modele Prisma pentru MongoDB: produs (volum, unități în pachet, preț, preț pe litru calculat, stoc, compoziție, imagini, SEO), categorie, ofertă (tip, perioadă, produse, banner), comandă, client, companie (IDNO, cod TVA, preț negociat), zonă de livrare, articol, autor, pagină statică, redirect.

În panou pot adăuga și modifica totul fără programator, inclusiv titlul SEO, descrierea, slugul și textul alternativ al imaginilor. La schimbarea unui slug se creează automat redirect 301. Prețurile se calculează numai pe server. Scăderea stocului și crearea comenzii se fac în aceeași tranzacție. Accesul e protejat și are roluri.

**Gata când:** adaug din panou un produs și o ofertă și apar pe site fără redeploy. Datele de test sunt marcate clar ca test.

## Task 08: Fundația SEO

- Funcție comună pentru metadata: titlu (circa 50-60 de caractere), descriere (circa 140-160), canonical absolut, Open Graph, Twitter Card. Nicio pagină cu titlu sau descriere duplicată.
- Metadata randată pe server pentru fiecare rută.
- `sitemap.xml` generat din date, cu `lastModified` real și imagini. `robots.txt` care blochează coșul, comanda, contul, panoul și previzualizările, dar nu CSS, JS sau imagini.
- Mediile de test sunt `noindex`.
- Redirecturile de domeniu, `www`, `https`, majuscule și slash final, într-un singur salt.
- Pregătire `hreflang` pentru `ro`, `ru` și `x-default`, activată doar când traducerea există.
- Imagini OG generate dinamic pe fiecare tip de pagină.
- Favicon, iconițe, manifest, antete de securitate.
- Pagină 404 utilă, cu categorii și căutare.
- HTML semantic: un singur H1 pe pagină, ierarhie corectă de titluri, `header`, `nav`, `main`, `footer`.

**Gata când:** un script parcurge toate rutele indexabile și confirmă cod 200, H1 unic, titlu și descriere unice, canonical corect.

## Task 09: Date structurate (JSON-LD)

`Organization` (sau `OnlineStore`), `WebSite`, `BreadcrumbList`, `Product` cu `Offer` (preț, MDL, disponibilitate, livrare, politică de retur), `ProductGroup` pentru variante, `CollectionPage` cu `ItemList`, `BlogPosting`, `LocalBusiness` doar cu adresă reală.

`AggregateRating` și `Review` numai din recenzii reale afișate pe pagină. Datele structurate corespund exact cu ce vede vizitatorul. Nu conta pe rezultate îmbogățite de tip FAQ.

**Gata când:** fiecare tip trece validatorul Schema.org și Rich Results Test fără erori.

## Task 10: Antet, subsol, navigație

- Antet: logo, Produse (cu categorii), Oferte, Pentru companii, Livrare, Blog, Contact, telefon apelabil, coș cu total.
- Bară subțire sus cu pragul de livrare gratuită și programul.
- Pe mobil: meniu și o bară fixă jos cu Produse, Telefon, Coș.
- Subsol: categorii, oferte, informații, pagini legale, date juridice, contacte identice peste tot.
- Breadcrumb pe toate paginile interioare. Linkurile sunt elemente `a` reale, vizibile în HTML.

**Gata când:** navigarea funcționează complet din tastatură.

## Task 11: Pagina principală

În această ordine:
1. Hero: H1 despre livrarea de apă potabilă, o frază cu informații concrete, butonul „Comandă apă”, link secundar pentru companii, scena izvorului (3D).
2. Comandă rapidă: produsele cele mai cumpărate, cu adăugare în coș direct.
3. Banner cu oferta principală, administrat din panou.
4. Produse populare.
5. Oferte curente.
6. Categorii: 9 L, sticle mici, pachete.
7. Cum funcționează: alegi, confirmăm, livrăm.
8. Calculator de consum: numărul de persoane dă cantitatea recomandată și un pachet. Ipoteza de calcul este afișată.
9. Pentru companii.
10. Calitatea apei: sursă, analize, certificate reale.
11. Recenzii reale. Dacă nu există, secțiunea nu apare.
12. Articole recente.
13. Întrebări frecvente.

Bannerele sunt HTML cu imagine, nu text desenat în imagine. Fără carusel automat în hero.

**Gata când:** pe un telefon pot pune un produs în coș din primele două ecrane.

## Task 12: Lista de produse și categoriile

Grilă cu filtre (volum, tip, mărime pachet, reducere) și sortare. Fiecare card: fotografie, nume, volum, preț, preț pe litru, preț vechi doar dacă a fost real, disponibilitate, cantitate, adăugare în coș. Fiecare categorie are o introducere scurtă și unică deasupra grilei, un text util dedesubt, întrebări și linkuri spre categorii apropiate. Dacă paginezi, folosești linkuri reale, fiecare pagină cu canonical propriu.

**Gata când:** fiecare categorie e utilă singură și filtrele nu generează pagini indexabile duplicate.

## Task 13: Pagina de produs

Galerie cu imagini, H1, preț și preț pe litru, selector de cantitate cu reduceri la volum, „Adaugă în coș” și „Comandă într-un click” (nume și telefon), termenul și costul livrării, garanția de ambalaj dacă există, tabelul de compoziție, descriere unică, întrebări, produse asociate. Pe mobil, butonul de cumpărare rămâne fix jos.

**Gata când:** niciun produs nu are descriere copiată de la altul.

## Task 14: Oferte și bannere

Pagina `/oferte` și pagina fiecărei oferte: ce conține, cât economisești în lei, condiții, perioada reală, produse, buton de cumpărare. Bannerele se programează din panou cu dată de start și final și au variante separate pentru mobil și desktop.

**Gata când:** o ofertă expirată dispare singură din bannere și se comportă conform regulilor din Task 01.

## Task 15: Coș și comandă

- Sertar de coș cu bară de progres spre livrarea gratuită și o recomandare relevantă.
- Comandă pe o singură pagină, fără cont obligatoriu, cu cât mai puține câmpuri: nume, telefon, adresă, interval, plată.
- Comutator persoană fizică / companie (IDNO, cod TVA, factură).
- Plată la livrare la lansare. Plata online (card prin maib sau altă bancă, MIA) stă în spatele unei interfețe separate și se integrează după documentația oficială și după ce am contractul.
- Stoc, preț și zonă validate pe server. Protecție la comenzi duble și spam.
- Confirmare pe email și notificare pentru mine (email și Telegram).

**Gata când:** o comandă de test ajunge de la produs până în panou.

## Task 16: Pentru companii

Pagină de vânzare pentru birouri, restaurante, hoteluri, grădinițe, săli de sport: beneficii concrete, reduceri la volum, livrare programată, factură și contract, calculator pe număr de angajați, formular de ofertă. Logo-uri de clienți doar cu acord.

**Gata când:** cererea de ofertă apare în panou cu starea „nouă”.

## Task 17: Anulat

Proprietarul nu vrea abonament. Nu există pagina `/abonament`, livrare periodică sau cont de client. Numerele celorlalte task-uri nu se schimbă.

## Task 18: Contact

Formular scurt, telefon, email, Viber/Telegram/WhatsApp dacă există, program, adresă, hartă încărcată doar la click.

**Gata când:** mesajul ajunge la mine și formularul e protejat de spam.

## Task 19: Livrare și returnare

Zone, costuri, termene, intervale, prag gratuit (din aceleași date ca la comandă), ce se întâmplă dacă nu ești acasă, ambalaj returnabil, produse deteriorate, dreptul de revocare și excepțiile lui, formular de retur.

**Gata când:** nicio cifră de aici nu contrazice coșul.

## Task 20: Pagini legale și consimțământ

Redactează proiecte pentru confidențialitate, termeni și cookies, pornind de la datele pe care site-ul le colectează efectiv. Ia în calcul Legea 195/2024 (protecția datelor, în vigoare din 23 august 2026), Legea 157/2014 (contractele cu consumatorii), Legea 105/2003 (protecția consumatorilor) și Legea 284/2004 (comerț electronic). Verifică textele în vigoare în surse oficiale.

Banner de consimțământ cu accept și refuz la fel de vizibile. Analiza și marketingul nu pornesc fără acord.

**Gata când:** textele există și sunt marcate „de verificat de jurist” în raportul tău.

## Task 21: Blog și plan de conținut

Blog cu categorii, autor real, data publicării și actualizării, cuprins, imagini, produse relevante, articole asociate, RSS.

Scrie `docs/plan-continut.md`. Pornește de la ipotezele de mai jos și validează-le cu date reale (Search Console, Keyword Planner). Nu inventa volume de căutare.
- „apă potabilă”, „livrare apă Chișinău”, „apă la domiciliu”, „apă pentru oficiu”, „apă 9 litri”, „apă îmbuteliată”
- „доставка воды Кишинев”, „питьевая вода с доставкой”

O singură pagină principală pentru fiecare intenție de căutare, ca paginile să nu concureze între ele. Propune 20 de articole grupate pe teme, cu linkuri spre categorii. Redactează primele trei ca ciorne nepublicate, cu surse.

**Gata când:** pot publica un articol din panou și apare în sitemap.

## Task 22: Analiză și conversii

GA4 și Google Search Console, evenimente de comerț (vizualizare produs, adăugare în coș, început comandă, comandă), clickuri pe telefon și mesagerie, cereri de la companii, urmărirea parametrilor UTM. Raport simplu în panou: comenzi, valoare medie, produse vândute. Email de coș abandonat numai cu consimțământ.

**Gata când:** o comandă de test apare corect în evenimente, o singură dată.

## Task 23: Performanță, accesibilitate, securitate

Ținte pe mobil: LCP sub 2,5 s, INP sub 200 ms, CLS sub 0,1. Lighthouse: performanță minimum 90, SEO 100, accesibilitate minimum 95, bune practici minimum 95. Componente client doar unde e nevoie de interacțiune. Imagini cu `next/image`, dimensiuni și `sizes` corecte. Verifică validarea intrărilor, limitarea cererilor, protecția panoului, secretele, copiile de rezervă.

**Gata când:** raportezi scorurile măsurate pe acasă, categorie, produs și articol. Dacă o țintă nu e atinsă, spui de ce.

## Task 24: Testare și lansare

Teste automate pentru coș, calculul prețurilor, comandă și redirecturi. Audit SEO complet al site-ului. Verifică: nicio valoare `[DE COMPLETAT]`, niciun produs de test, niciun link rupt, niciun `noindex` greșit. Scrie `docs/lansare.md` cu pașii pentru DNS pe ambele domenii, SSL, variabile, backup, Search Console, Bing Webmaster Tools, trimiterea sitemapului.

**Gata când:** lista de lansare e bifată integral.

## Task 25: Versiunea în rusă

Traduceri naturale pentru interfață, produse, categorii, oferte, pagini și metadata, cu `hreflang` reciproc și selector de limbă. Fără redirect automat după limba browserului. O pagină netradusă nu se publică în rusă. Traducerile trebuie revăzute de un vorbitor nativ.

**Gata când:** fiecare pagină `/ru` are perechea ei și canonical propriu.

## Task 26: Anulat

Proprietarul nu vrea documente în plus.
