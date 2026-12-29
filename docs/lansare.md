# Lansarea

Starea de acum: **magazinul nu poate fi lansat**. Lipsesc datele reale ale proprietarului, confirmarea juristului, domeniile și conturile. Ce rulează azi este magazinul de probă pe Vercel cu MongoDB Atlas, cu `MEDIU="test"` (tot site-ul este ascuns de Google).

`[x]` = verificat pe calculator, pe baza de test. `[ ]` = de făcut. Bifele de cod nu spun nimic despre serverul real: după publicare se reiau pașii din secțiunea 7.

## 1. Lista de lansare

### Verificat în cod

- [x] `npm test`: 374 de teste trec (build de producție și `next dev`)
- [x] Coș și comandă: `teste/cos.spec.ts`, `teste/comenzi.spec.ts`
- [x] Calculul prețurilor: `teste/preturi.spec.ts`, `teste/reguli.spec.ts`, `teste/produs.spec.ts`
- [x] Redirecturi (domenii, `www`, `https`, majuscule, adrese vechi): `teste/seo.spec.ts`, `teste/reguli.spec.ts`, `teste/panou.spec.ts`. Probate cu antete trimise de teste, nu cu DNS real
- [x] Audit SEO cu `check:seo --productie` pe build local: 21 de pagini indexabile fără erori; 36 de linkuri interne și imagini fără niciunul rupt; singura pagină legată cu `noindex` este `/cos`, intenționat. Titlurile și descrierile prea scurte sau prea lungi apar ca atenționări
- [x] Cache-ul se golește singur după pornirea serverului
- [x] `npm run lint` (ESLint, culori, contrast) și verificarea de tipuri

Pe baza de test, `check:launch` eșuează corect: 15 câmpuri necompletate în `config/site.ts`, date de test, poze de probă și texte legale neconfirmate.

Un test (`teste/panou.spec.ts`, schimbarea adresei) a picat o singură dată, la Task 23: imediat după redenumire, adresa veche a răspuns 200 în loc de 308. Nu s-a reprodus în două rulări complete și 25 de redenumiri la rând; cauza nu este dovedită (probabil o pagină regenerată chiar în clipa salvării). Dacă apare pe site, `POST /api/invalideaza` o repară.

### De la proprietar (blochează lansarea)

- [ ] Datele firmei în `config/site.ts`, fără `[DE COMPLETAT]`
- [ ] Produse reale (prețuri, stoc, poze, compoziție din buletin) și zone de livrare reale
- [ ] Datele și conturile de test șterse din baza de producție
- [ ] Textele legale și de revocare confirmate de jurist; apoi `legalRo.proiect` (`dictionare/legal.ts`) și `livrare.revocare.proiect` (`dictionare/ro.ts`) se golesc (`""`)
- [ ] `npm run check:launch` trece pe baza de producție
- [ ] Domeniile `apapotabila.md` și `aquatodoor.md` înregistrate
- [ ] Unde stă site-ul (secțiunea 2), apoi conturile: Atlas, Resend, stocare pentru imagini, Google, Bing
- [ ] Pe site-ul publicat: o comandă de probă, emailul și Telegramul primite, `check:seo` fără erori

Restul listei de date este în `docs/de-facut-de-proprietar.md`.

`check:launch` recunoaște datele de probă și după ce li s-a scos marcajul sau cuvântul „test” numai după poze (`resurse/imagini-demo`) și coduri `TEST…`. Un preț, un stoc sau un text inventat, scris de mână peste ele, nu îl poate recunoaște niciun script: catalogul se citește și cu ochii. Cel mai sigur este o bază de producție nouă, goală, nu baza de probă redenumită.

## 2. Vercel sau server propriu

Codul merge azi complet pe un singur server cu `next start`. Pe Vercel rămân de rezolvat punctele de mai jos.

| Subiect | Server propriu (recomandat în `docs/arhitectura.md`) | Vercel (proba de acum) |
|---|---|---|
| Începutul și sfârșitul ofertelor | `instrumentation.ts`, la 30 de secunde, fără cron | Cronometrul nu rulează între cereri. Cron extern care face `POST /api/sarcini/oferte` la un minut, cu `Authorization: Bearer <SECRET_INTERN>` (cronul Vercel face numai GET). Fără el, paginile se împrospătează cu întârziere; comanda calculează oricum prețul corect pe server |
| Golirea cache-ului după pornire | automată, la o secundă după pornire | nu rulează și nu trebuie după un deploy (paginile se construiesc din nou). După o modificare directă în bază: `POST /api/invalideaza` de mână |
| Limitele de cereri (comenzi, formulare, parole) | în memorie, corecte pe un proces; se pierd la repornire | **slabe**: fiecare instanță numără separat. Se pune limitare în Vercel Firewall sau Cloudflare, ori se mută contoarele în bază (cod nescris) |
| Imagini încărcate din panou | pe disc, în `DOSAR_IMAGINI`; se includ în copia de rezervă | **nu merg**: discul este numai pentru citire. Se văd doar pozele din proiect. Trebuie adaptorul Cloudflare R2, care nu este scris |
| Copii de rezervă | `npm run db:backup` programat pe server | nu există pe server: comanda se rulează de pe alt calculator, cu `DATABASE_URL` de producție |
| Cost și termeni | circa 20-24 € pe lună plus Atlas; cineva administrează serverul | pentru vânzare trebuie plan Pro (planul gratuit nu permite uz comercial) |

**Adaptorul R2.** `MEDIU="productie"` cere variabilele `R2_*`, dar codul păstrează imaginile numai pe disc (`lib/stocare/index.ts`). Înainte de lansare se hotărăște: se scrie adaptorul (obligatoriu pe Vercel) sau, pe server propriu, se renunță la cerința din `lib/mediu.ts`. Nu se completează variabilele cu valori inventate.

## 3. Variabile

Lista și explicațiile sunt în `.env.example`; pornirea se oprește cu lista lipsurilor.

| Variabilă | La lansare |
|---|---|
| `DATABASE_URL` | baza de producție din Atlas, fără `serverSelectionTimeoutMS` |
| `MEDIU` | `productie`, numai pe site-ul real; orice altă valoare îl ascunde de Google |
| `SECRET_AUTH`, `SECRET_INTERN` | secrete noi, diferite de cele de probă |
| `R2_*` | vezi secțiunea 2 |
| `RESEND_API_KEY`, `EMAIL_EXPEDITOR`, `EMAIL_NOTIFICARI` | domeniul verificat în Resend; după schimbare se reface build-ul |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | opțional |
| `GA4_ID`, `GOOGLE_SITE_VERIFICATION` | intră în build: după schimbare se reface |
| `DOSAR_IMAGINI`, `DOSAR_BACKUP` | pe server propriu, dosare în afara celui care se înlocuiește la publicare |

Parola bazei și cheile nu se trimit prin conversații sau email. Cele care au fost trimise astfel se schimbă înainte de lansare.

## 4. Baza de date și primul cont

1. În Atlas: cluster de producție separat de probă (Flex are o copie pe zi; planul gratuit M0 nu are), utilizator cu drepturi numai pe această bază, acces de rețea limitat la server unde se poate (pe Vercel adresele nu sunt fixe).
2. De pe un calculator de încredere, cu `DATABASE_URL` de producție setat în consolă: `npm run db:push`, apoi `npm run panou:admin -- adresa@domeniu "Nume"`. `npm run db:seed` nu se rulează.
3. Catalogul: `node scripts/catalog.mts` arată ce ar pune în bază, iar cu `scrie` pune categoriile, produsele, pozele provizorii și termenul de livrare. Prețurile lipsă („preț la cerere”) se completează în panou. Categoriile păstrează adresele din `lib/date/date-test.ts`: de ele țin textele din cod și linkurile de pe pagina pentru companii. Apoi `POST /api/invalideaza`.

## 5. DNS și SSL

Patru gazde: `apapotabila.md`, `www.apapotabila.md`, `aquatodoor.md`, `www.aquatodoor.md`. Toate ajung la aplicație; ea face redirectul 308 spre `https://apapotabila.md`, cu calea și parametrii.

**Vercel:** se adaugă toate patru în proiect, la Domains, fără redirect configurat acolo (îl face aplicația). La registrator se pun exact înregistrările pe care le arată Vercel; certificatele sunt automate. Vercel trece singur `http` în `https` înaintea aplicației, deci `http://aquatodoor.md` face două salturi.

**Server propriu:** înregistrări `A` (și `AAAA`) pentru toate patru spre server; porturile 80 și 443 deschise. Caddy obține certificatele. Configurație neprobată:

```
apapotabila.md, www.apapotabila.md, aquatodoor.md, www.aquatodoor.md,
http://apapotabila.md, http://www.apapotabila.md, http://aquatodoor.md, http://www.aquatodoor.md {
	reverse_proxy 127.0.0.1:3000
}
```

Blocurile `http://` explicite lasă redirectul în seama aplicației, într-un singur salt. `Host` și `X-Forwarded-Proto` trec neschimbate.

## 6. Publicarea

**Vercel:** variabilele în Settings, Environment Variables (Production), apoi deploy din GitHub. Build-ul citește baza, deci Atlas trebuie să îl primească.

**Server propriu** (Node 22.18 sau mai nou, fără Docker; disponibilitatea Hetzner CPX22/CPX32 se verifică la comandă): `npm ci`, `npm run build` într-un dosar nou, comutarea legăturii, repornirea serviciului `systemd` care rulează `npm run start -- -p 3000` cu variabilele dintr-un fișier citit numai de el. `PORT` trebuie să ajungă în mediu (din `-p` îl pune Next.js): de el depind ofertele și golirea cache-ului. Se verifică în jurnal că nu apare „Cache-ul nu a putut fi golit”.

## 7. Verificări după publicare

1. `npm run check:seo -- https://apapotabila.md`: pagini, H1, canonical, `noindex`, linkuri, imagini și ancore.
2. `curl -sI "http://www.aquatodoor.md/produse?utm_source=a"`: 308 spre `https://apapotabila.md/produse?utm_source=a` (pe Vercel, după saltul spre `https`).
3. `curl -I https://apapotabila.md/`: fără `X-Robots-Tag: noindex`.
4. O comandă reală de probă, anulată apoi din panou; emailul și Telegramul primite; evenimentul `purchase` în GA4 „În timp real”.
5. O imagine încărcată din panou apare pe site și după o repornire sau un deploy nou.
6. Rich Results Test pe un produs și un articol.

## 8. Copii de rezervă

- Zilnic: `npm run db:backup` cu `DATABASE_URL` de producție și `DOSAR_BACKUP` într-un loc închis, apoi mutată în alt loc decât serverul. Conține date personale: se hotărăște cât se păstrează.
- Imaginile nu sunt în bază: se copiază separat (`DOSAR_IMAGINI` sau R2).
- O dată înainte de lansare și apoi periodic, se probează refacerea într-o bază goală: `npm run db:backup -- --restaureaza <dosar>`.

## 9. Google și Bing

1. [Search Console](https://search.google.com/search-console): proprietate de tip domeniu pentru `apapotabila.md`, verificată prin DNS (acoperă `www` și `http`). Alternativa: `GOOGLE_SITE_VERIFICATION` și build nou.
2. La „Sitemaps”: `https://apapotabila.md/sitemap.xml`.
3. La „Inspectare URL”: prima pagină, o categorie, un produs, apoi „Solicită indexarea”.
4. Se adaugă și `aquatodoor.md`, pentru a vedea că adresele lui sunt raportate ca redirecturi. Nu i se trimite sitemap.
5. [Bing Webmaster Tools](https://www.bing.com/webmasters): import din Search Console sau verificare prin DNS, apoi același sitemap.
6. După o săptămână și după o lună: paginile neindexate și motivele lor.
