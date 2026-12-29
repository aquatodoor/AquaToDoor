# Direcția vizuală

Regulile după care arată site-ul. Toate componentele sunt vizibile la `/design-system` (noindex). Dacă o regulă trebuie schimbată, se schimbă aici și în cod în același timp.

## 1. Ideea

**Apă limpede, piatră udă, lumină de dimineață, ca într-o fotografie.** Natura se vede în imagini realiste, nu în desene. Pagina e sobră: o fotografie mare, titlu scurt, mult spațiu, puține elemente.

| Ce | Cum |
|---|---|
| Imaginea de sus | pe toată lățimea, bidonul așezat pe o piatră udă în apă limpede, soare cald; titlul HTML stă în cerul ei și pe telefon culcat (`culcat:`); coloana de text rămâne fără stropi (`componente/magazin/Erou.tsx`) |
| Fotografiile de produs | fond deschis albăstrui, aceeași lumină și același unghi, format 4:5, umbră de contact și oglindire în apă; o poză cu paharul, ca reper de mărime |
| Interfața | suprafețe albe, linii subțiri, colțuri mici și egale, fără ornamente |

Nu facem: frunze sau alt decor vegetal desenat (vegetația apare numai în peisajele randate, la fel de reală ca restul), ilustrații vectoriale (sticle, pietre, picături desenate), gradiente decorative și pete difuze, sticlă mată, rânduri de trei carduri identice cu iconiță, temă întunecată, emoji.

## 1.1 Imaginile

Sunt randări prin path tracing ale unor modele construite în cod cu three, făcute o singură dată, nu în browserul vizitatorului. Nu sunt fotografiile produselor reale și se înlocuiesc cu acestea când există. Sursele și licențele: `docs/surse-imagini.md`.

```
npm run randari                                   toate, la calitate finală
node scripts/randare/randeaza.mts erou --ciorna   una, mică și rapidă
```

- Cere o placă video cu WebGPU. Rezultatul se salvează în `resurse/randari/` și se comite.
- Modelele, materialele și apa stau în `lib/3d/` (le refolosește Task 06); așezarea, lumina și camera, în `scripts/randare/scene/`; mărimile, în `scripts/randare/lista.mts`.
- Scriptul rulează `.ts` fără build, deci numai sintaxă care se poate șterge (fără `enum`, fără câmpuri declarate în constructor).
- Prin bidon se vede ce e în spate, răsturnat: un obiect mic și închis în fundal arată ca o impuritate în apă. Din același motiv, în compozițiile cu mai multe produse bidonul nu stă în fața altuia.
- Semne care trădează o randare și se evită: picături la pași egali, dale repetate sau caustice în caroiaj (fundul se presară, lumina vine din zgomot), obiecte fără umbră de contact, coroane de stropi simetrice.
- Produsele (`npm run produse`) sunt randate cu Blender: `scripts/produse/produs.py` construiește bidonul, sticlele, baxul și paharul, `eticheta.mts` desenează eticheta cu sigla. Cere `BLENDER=calea spre blender.exe` și o placă RTX. Aceeași etichetă stă și pe bidonul din scena de sus.
- Etichetele se citesc clar oriunde, inclusiv prin folia baxului.

## 2. Tipografie

- **Literata** (`font-titlu`): titluri, prețuri, cifre de citit dintr-o privire. Greutate 400 la `h1` și `h2`, 500 la `h3`.
- **Manrope** (`font-sans`): text, interfață, butoane, etichete.

Ambele au română și chirilică. Se încarcă în `componente/tema/fonturi.ts`; numai `latin` și `latin-ext` se preîncarcă (circa 135 KB). Literata **nu** are axa `opsz`: ar adăuga circa 105 KB, iar viteza este înaintea aspectului.

Scara este fluidă și înlocuiește mărimile Tailwind (`app/globals.css`):

| Clasă | Telefon → ecran lat (px) | Folosire |
|---|---|---|
| `text-xs` | 12 | note, marcaje de test |
| `text-sm` | 14 | text secundar, etichete |
| `text-base` | 16 → 17 | text curent |
| `text-lg` | 18 → 20 | introduceri |
| `text-xl` | 20 → 24 | `h3`, nume de produs |
| `text-2xl` | 24 → 32 | titlu de panou |
| `text-3xl` | 30 → 44 | `h2`, preț |
| `text-4xl` | 36 → 60 | `h1` de pagină |
| `text-5xl` | 42 → 82 | titlu de prima pagină |
| `text-6xl` | 48 → 112 | rezervat: o singură cifră sau un singur cuvânt |

Titlurile nu rup cuvinte. Un titlu cu text din panou (nume de produs, ofertă, articol, categorie) primește clasa `titlu-incape` și `style={incape(text)}` (`lib/incape.ts`), într-un părinte `@container`; mărimea obișnuită se schimbă cu `--marime`. `break-word` din `globals.css` e numai plasa pentru text fără loc de rupere.

Un rând de text curent are cel mult circa 65 de caractere (`max-w-prose`). Cifrele din coloane folosesc `tabular-nums`; prețul pe litru nu.

## 3. Grilă și ritm

- `cadru`: lățimea comună (maxim 80rem) și marginile laterale. Orice secțiune are conținutul într-un `cadru`.
- `grila`: 12 coloane.
- Spațierea este pe multipli de 4 px (scara Tailwind).
- **Asimetrie controlată:** titlul pe 4–8 coloane, conținutul pe restul; nu se centrează tot. Exemplu: titlu `lg:col-span-4`, conținut `lg:col-span-8`.
- **Prima pagină:** produsul din scena de sus nu se taie la nicio fereastră. Sub `md`, textul stă deasupra și cadrul 4:5 se vede întreg dedesubt. De la `md`, textul stă în stânga, peste cadrul 2:1, sau peste cel 4:1 la ferestre foarte late; produsul e la 68% din lățime în randare și în CSS (`object-position`), deci se pierde numai apă din margini. Cine schimbă una schimbă și cealaltă.
- Secțiunile alternează `fundal`, `suprafata`, `fundal-adanc`, despărțite prin spațiu.

## 4. Forme și adâncime

| Token | Folosire |
|---|---|
| `rounded-camp` | câmpuri, etichete, elemente mici |
| `rounded-control` | butoane, selector de cantitate |
| `rounded-card` | carduri |
| `rounded-panou` | bannere, carduri de ofertă |

Umbre (`shadow-mica`, `shadow-medie`, `shadow-mare`) numai la ce plutește: toast, sertar. Cardurile au doar o linie.

## 5. Culori

Numai din `config/theme.ts` și `config/nuante.ts`. Perechile text–fundal permise sunt în `config/perechi.ts`.

| Culoare | Rol |
|---|---|
| `accent` | **numai cumpărare și oferte**: „Adaugă”, „Comandă”, eticheta de reducere. Dacă apare în altă parte, nu mai înseamnă nimic |
| `primary` | brand, linkuri, focus, acțiuni care nu cumpără |
| `secondary`, `apa*` | apă: niveluri, selecție de text, scene 3D |
| `adanc` | stare apăsată |
| `nisip`, `piatra*` | panouri calde, margini |
| `spuma`, `fundal`, `suprafata` | fundaluri luminoase |
| `nature`, `succes` | disponibilitate, confirmări |
| `avertizare`, `eroare` | stări; `avertizare` marchează și datele de test |

Elementele grafice au nevoie de contrast 3:1; textul, de 4,5:1. Randările își iau culorile din aceeași temă: după o schimbare de culoare se refac.

## 6. Componente

| Componentă | Fișier | De știut |
|---|---|---|
| `Buton` | `componente/ui/Buton.tsx` | `cumpara`, `principal`, `secundar`, `discret`; `mic`, `mediu`, `mare`; cu `href` devine link; `incarca` + `textIncarcare` |
| `Camp`, `CampText`, `CampLista`, `Bifa`, `Comutator` | `componente/ui/Camp.tsx` | etichetă vizibilă mereu; `ajutor`, `eroare`, `seVerifica` |
| `SelectorCantitate` | `componente/ui/SelectorCantitate.tsx` | ținte de 44 px, se poate scrie numărul |
| `Reducere`, `Eticheta`, `Disponibilitate` | `componente/ui/Etichete.tsx` | etichetă dreptunghiulară; starea are iconiță și text, nu doar culoare |
| `Erou` | `componente/magazin/Erou.tsx` | scena de sus; textul vine prin proprietăți |
| `Breadcrumb`, `Acordeon` | `componente/ui/` | acordeonul merge fără JavaScript |
| `StareGoala`, `StareEroare`, `Incarcare`, `Schelet` | `componente/ui/Stari.tsx` | fiecare listă are stare goală, de eroare și de încărcare |
| `FurnizorToast`, `useToast` | `componente/ui/Toast.tsx` | cel mult 3; erorile nu dispar singure |
| `Iconita` | `componente/ui/Iconita.tsx` | un singur set: grilă 24, linie 1,6 la orice mărime. O iconiță nouă se desenează aici |
| `CardProdus` | `componente/magazin/CardProdus.tsx` | `imagine` 4:5 și `actiuni` sunt locuri libere. Epuizat: un singur mesaj (`Epuizat`), fără controale moarte |
| `AdaugaInCos` | `componente/magazin/AdaugaInCos.tsx` | cantitate + cumpărare, cu stările lui; în spațiu îngust stau unul sub altul, pe toată lățimea |
| `CardOferta` | `componente/magazin/CardOferta.tsx` | fotografia lângă detalii de la `lg`, ca prețul și butonul să fie pe același ecran; prețul ofertei mare; prețul fără ofertă tăiat numai dacă e real; economia și procentul se calculează din ele |
| `Banner` | `componente/magazin/Banner.tsx` | fotografie lată cu loc liber în stânga; titlul este HTML, niciodată în imagine |
| `TabelCompozitie` | `componente/magazin/TabelCompozitie.tsx` | fără buletin, arată starea goală |
| `SertarCos`, `BaraLivrare` | `componente/magazin/` | pe telefon urcă de jos; pragul de livrare și subtotalul vin de la server |

Stări cerute la tot ce se poate apăsa: indicare, focus vizibil (contur de 2 px: `primary`, iar pe suprafețele închise alb, prin clasa `pe-inchis`), apăsat, dezactivat; unde e cazul, încărcare, eroare și gol. Ținta de atingere are minimum 44 px. Un control dezactivat își pierde culoarea și primește fond gri, dar textul rămâne lizibil (4,5:1).

Focusul nu se pierde niciodată pe `body`: un buton ajuns la limită primește `aria-disabled`, nu `disabled`; după ștergerea unei linii din coș focusul trece la linia următoare, iar la coș gol pe titlu.

Mesajele toast plutesc sus pe telefon, ca să nu acopere butonul apăsat, și jos în dreapta pe ecran lat. Cât sertarul e deschis stau în el, în flux, sub antet, câte unul (`GazdaToast`): nu acoperă închiderea sau comanda. Orice alt `<dialog>` modal le dă la fel un loc în flux. La închidere, focusul trece la mesajul rămas sau se întoarce în afara zonei de mesaje.

Textele vin din dicționare sau din bază, prin proprietăți. Componentele nu conțin texte.

Componentele client sunt numai cele cu interacțiune: `AdaugaInCos`, `SelectorCantitate`, `Toast`, `SertarCos`.

### Imaginea de distribuire

`componente/grafica/ImagineOg.tsx`: scena de sus (`resurse/randari/og-fundal.jpg`), cu sigla și titlul paginii în cer și domeniul dedesubt. Ruta `/og` o trimite ca JPEG (circa 100 KB); ca PNG, cu fotografie în fundal, trecea de 600 KB. Imaginile se desenează la build, într-o funcție cu `"use cache"`.

## 7. Mișcare

Scurtă și discretă (`ease-apa`), numai pe `transform` și `opacity`: `animate-apare`, `animate-reflex` (schelete), rotirea indicatorului de încărcare, sertarul, fotografia care se apropie puțin la indicarea cardului. La `prefers-reduced-motion` totul se oprește.

## 8. Ce urmează

**Scena vie (Task 06, `componente/3d/`)**
- Nu redesenează scena în timp real: un model randat în browser arată mai slab decât fotografia. Peste fotografia din `<picture>` stă o pânză transparentă cu apa în mișcare și stropii; bidonul, piatra și cerul rămân pixelii fotografiei.
- Stropii sunt două filme randate cu același trasor, din aceeași cameră, numai pe zona lor. Forma (`lib/3d/strop.ts`) este o coroană de strop, ca în fotografiile ultrarapide: o pânză continuă de apă cu buza îngroșată și zdrențuită, din care ies câteva limbi curbate diferit, groase la bază, rupte în picături numai spre vârf, plus picături desprinse. Nu se desenează fire subțiri paralele sau șiraguri de boabe. Pornește neuniform, crește, se deschide și se destramă în picături care cad. Fotografia statică este un moment din aceeași simulare, deci filmul pornește exact din ea. Înaintea stropului, o undă ajunge la piatră.
- După ce stropul cade, apa rămâne liniștită 1,5-7,5 s, apoi vine altul, puțin mai iute sau mai lent. Stânga și dreapta au pauze independente.
- Apa vine toată din placa randată fără stropi și fără caustice. Lumina de pe fund se pune la redare din harta randată (`erou-caustice.webp`), ca desenul să poată călători și să se schimbe; la momentul zero e aproape cel din fotografie, iar scena apare printr-o topire de 2,5 s, care acoperă diferența.
- Din aceeași scenă ies: măștile (apă, produs, zona stropilor), placa, harta luminii, filmele și `erou-scena.json` (`resurse/randari/`). `npm run randari` le reface; `npm run check:3d` verifică tema și mărimea (filmele unui cadru de ecran sub 500 KB). Cadrul panoramic folosește filmele celui lat.
- Valuri care trec, cercuri unde cad picăturile, picături mici din când în când, cercuri la cursor și atingere. Totul pornește de la zero și crește în circa 2,5 s.
- Rămâne fotografia: mișcare redusă, economisire de date, sub 4 GB sau 4 nuclee, fără WebGL2 cu placă grafică reală, dacă browserul nu redă singur filmele sau dacă se pierde contextul. Sub 45 de cadre pe secundă scena trece pe treapta redusă (75% din rezoluție, fără undele cele mai mici, un singur strat de lumină, mai puține picături), iar sub 40 pe treapta redusă rămâne fotografia. `?scena=3d|static` forțează varianta (nu în producție).
- O scenă se pune cu `<PornitorScena />` lângă `<picture>`; e activă cel mult una (`componente/3d/coordonator.ts`): următoarea pornește când cea veche s-a depărtat de ecran sau i se mai vede doar o margine.

**Peisajele (`componente/magazin/Peisaj.tsx`, `componente/3d/peisaj/`)**
- Cerute de proprietar: munți, verdeață și izvor, realiste. Valea și izvorul sunt pe prima pagină; lacul încheie prima pagină, `/produse` și `/blog` (`AjutorCantitate`). Textul nu stă niciodată peste brazi sau stânci: `componente/magazin/Peisaj.tsx` are pentru asta patru așezări.
- Sunt scene Blender construite în cod (`scripts/peisaje/`), cu modele scanate, relief real și, la izvor, apă simulată fizic. Browserul primește fotografia randată, o hartă mică (adâncime, frunziș, apă) și filmul apei. Motorul e WebGL direct, fără three.
- Mișcarea: camera alunecă puțin la derulare și după cursor, frunzișul tremură, umbrele norilor trec, apa curge. Pornește de la zero, după topire. Condițiile în care rămâne fotografia sunt cele de mai sus.
- Apa de deasupra subsolului se mișcă pe toate paginile, cu același motor și un shader al ei (`APA`): undele tulbură fundul și lumina se plimbă pe el. E mică, deci e singura care poate merge lângă altă scenă; departe de ecran se închide.
- Sunt imagini de prezentare. Textul de lângă ele nu spune și nu sugerează că apa vândută vine de acolo.

**Prima pagină (`app/[limba]/(magazin)/page.tsx`, `componente/acasa/`)**
- O secțiune fără date reale nu apare. Capul unei secțiuni: `TitluSectiune` (linie, titlu, o frază concretă).
- Comanda rapidă e o foaie de comandă cu rânduri joase, nu carduri; primul „Adaugă” rămâne în primele două ecrane de telefon (`teste/acasa.spec.ts`).
- Produsele populare se trag cu degetul pe telefon; categoriile stau ca pe un raft, cu lățimi 5/4/3 și aceeași linie de jos.
- Pe tabletă în picioare (`tableta:`) fotografia de sus stă jos, la 28rem, ca stropii să nu fie tăiați; la 1024-1279 px produsul e la 30% în `object-position`.

**Pentru companii (`componente/companii/`)**
- Scena de sus este randarea de birou, fără 3D: stă în dreapta, iese din grilă și se pierde în fond. Fondul secțiunii urmează culorile randării.
- Calculatorul desenează nivelul apei din stoc pe patru săptămâni (dinți de fierăstrău); reducerile la volum coboară în trepte.

**Lista de produse și categoriile (`componente/catalog/`)**
- Capul paginii: titlu, introducere, trei cifre din date și randarea care seamănă cu ce e în listă (sau fotografia categoriei din panou). Sub 30rem fotografia lipsește, ca primul produs să fie pe primul ecran.
- Filtrele și sortarea se aplică în pagină, cu CSS (`lib/catalog.ts`): fără parametri în adresă, fără cereri, și fără JavaScript. Un filtru apare numai dacă are cel puțin două valori. O pagină cu grilă își cere lățimea cu `data-lat`.
- Nu există paginare: catalogul e mic.

**Coșul (`lib/cos/`)**
- În browser se țin numai liniile și totalul primit de la server (`calculeazaCosPublic`); browserul nu socotește prețuri. `ButonCos` adaugă și anunță, `TotalCos` arată totalul în antet și jos.

**Pagini și task-urile următoare**
- `FurnizorToast` e în layout-ul magazinului; sub `lg` mesajele stau deasupra barei de jos.
- Un antet lipit sus (Task 10) trebuie să țină cont de mesajele toast, care pe telefon apar sus.
- Fonturile imaginilor Open Graph sunt în `resurse/fonturi/`; un caracter nou în afara latinei și chirilicei cere refacerea fișierelor.
- Sigla AquaToDoor stă în `config/sigla.ts`, cu culorile ei (nu urmează tema). De acolo ies `/sigla.svg` (antet, meniu, subsol), `/sigla.png` (datele structurate), iconițele, imaginile de distribuire și etichetele produselor.
