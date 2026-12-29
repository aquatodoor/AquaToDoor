# Plan de conținut

Cuvintele cheie sunt ipoteze. Volume de căutare nu avem: se validează în Search Console și Keyword Planner după lansare. Observație din căutări (27 decembrie 2026): la livrare în Chișinău apar mai ales firme cu bidoane de 19 litri (apabuna.md, apapura.md, livrare-apa.md, pelican.md), deci „9 litri” ne diferențiază.

## Cuvinte cheie: o singură pagină principală pentru fiecare intenție

| Cuvinte cheie | Intenție | Pagina țintă |
|---|---|---|
| apă potabilă, livrare apă Chișinău, apă la domiciliu | comandă cu livrare | `/` |
| доставка воды Кишинев, питьевая вода с доставкой | aceeași, în rusă | `/ru` (Task 25) |
| apă îmbuteliată | catalog, comparare prețuri | `/produse` |
| apă 9 litri, bidon apă 9 litri | cumpărare format | `/produse/apa-9-litri` |
| apă în sticle mici, apă 0,5 litri | cumpărare format | `/produse/sticle-mici` |
| pachet apă, bax apă | cumpărare în cantitate | `/produse/pachete` |
| apă pentru oficiu, apă pentru firme | comandă de firmă | `/pentru-companii` |
| cost livrare apă, zone livrare | condiții | `/livrare-si-returnare` |

Blogul răspunde numai la întrebări informaționale și trimite spre pagina comercială. Un articol nu are în titlu cuvântul cheie principal al unei categorii fără o întrebare în jurul lui.

## Validare după lansare

Cuvintele din tabelul de mai sus rămân ipoteze până la pașii aceștia (cer domeniul publicat și conturile proprietarului):

1. Search Console: adaugă proprietatea de domeniu și trimite `sitemap.xml`. După 4 săptămâni, exportă din „Performanță” interogările, cu afișări, clicuri, poziție și pagina afișată.
2. Keyword Planner: cere idei și volume pentru cuvintele din tabel, cu locația Moldova, în română și rusă. Notează aici intervalele și data.
3. Dacă aceeași interogare afișează două pagini, rămâne pagina din tabel; cealaltă trimite spre ea și își schimbă titlul.
4. O interogare informațională cu afișări, fără articol, intră în listă; un articol fără cerere după date iese din plan.

## 20 de articole

| # | Titlu | Linkuri spre pagini comerciale |
|---|---|---|
| | **Consum și comandă** (`/blog/categorie/consum-si-comanda`) | |
| 1 | Câtă apă să comanzi pentru familie într-o săptămână (ciornă) | `/produse/apa-9-litri` |
| 2 | Bidon de 9 litri sau sticle mici: ce alegi pentru acasă | `/produse/sticle-mici` |
| 3 | Cum calculezi prețul pe litru al apei îmbuteliate | `/produse/pachete` |
| 4 | Apă pentru un eveniment: câte sticle la numărul de invitați | `/produse/pachete` |
| 5 | Comanda de apă în Chișinău: ce verifici înainte | `/livrare-si-returnare` |
| | **Etichetă și calitate** (`/blog/categorie/eticheta-si-calitate`) | |
| 6 | Cum citești eticheta apei îmbuteliate (ciornă) | `/produse` |
| 7 | Cum citești un buletin de analiză a apei | `/despre-noi`, `/produse` |
| 8 | Apă plată sau carbogazoasă: ce scrie pe etichetă | `/produse/sticle-mici` |
| 9 | De unde vine apa pe care o comanzi: sursă și îmbuteliere | `/despre-noi`, `/produse` |
| 10 | Robinet sau îmbuteliată: cum compari costul pe litru | `/produse/apa-9-litri` |
| | **Păstrare și folosire** (`/blog/categorie/pastrare-si-folosire`) | |
| 11 | Cum păstrezi apa îmbuteliată acasă și la birou (ciornă) | `/produse/apa-9-litri` |
| 12 | Dozator de apă: unde îl așezi și cât de des îl igienizezi | `/produse/apa-9-litri` |
| 13 | Cum schimbi bidonul pe dozator fără să contaminezi apa | `/produse/apa-9-litri` |
| 14 | Ce faci cu ambalajele goale: returnare și reciclare | `/livrare-si-returnare` |
| 15 | Apă de rezervă acasă: cât ții și cum rotești stocul | `/produse/pachete` |
| | **Birouri și firme** (`/blog/categorie/birouri-si-firme`) | |
| 16 | Câtă apă consumă un birou pe lună: calcul pe angajat | `/pentru-companii`, `/produse/apa-9-litri` |
| 17 | Apă pentru restaurante și cafenele: ce format alegi | `/pentru-companii`, `/produse/apa-9-litri` |
| 18 | Apă în sala de sport: sticle mici sau bidoane | `/produse/sticle-mici` |
| 19 | Apă pentru grădinițe și școli: ce documente ceri furnizorului | `/pentru-companii`, `/produse/apa-9-litri` |
| 20 | Ce pregătește o firmă înainte de prima comandă de apă | `/pentru-companii`, `/produse/apa-9-litri` |

Ciornele sunt în `docs/articole/`; `npm run articole:ciorne` le pune în panou, nepublicate. Se publică împreună, fiindcă au linkuri între ele. Articolele 5, 7, 9, 14 și 19 cer date reale de la proprietar.
