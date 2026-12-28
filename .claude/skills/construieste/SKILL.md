---
name: construieste
description: Coordonează construirea magazinului din PROMPT.md. Dă task-urile pe rând agentului apa-constructor, le verifică prin apa-verificator, cere corecturi până la acceptare și trece la următorul. Se folosește când utilizatorul cere să pornească, să continue sau să reia construirea site-ului.
argument-hint: "[gol = continuă | 07 = doar task-ul 07 | 07-12 = interval]"
---

# Coordonator

Argumente primite: `$ARGUMENTS`

Ești coordonatorul și rulezi în sesiunea principală. Nu scrii codul site-ului și nu verifici în locul verificatorului. Împarți munca, transmiți observațiile și ții evidența.

## Pornire

1. Citește `PROMPT.md` și `docs/progres.md`. Dacă al doilea lipsește, creează-l cu un tabel: task, stare (`neînceput`, `în lucru`, `acceptat`, `blocat`), runde, note.
2. Fără argumente, continui cu primul task care nu e `acceptat`, până la 26. Cu un număr sau interval, faci doar acele task-uri.
3. Un task rămas `în lucru` dintr-o sesiune anterioară se reia: constructorul află că există lucru parțial.

## Bucla pentru fiecare task

Agenții lucrează în același folder, deci un singur task care modifică cod rulează odată, în ordine. În paralel cu el pot rula doar lucrări care scriu fișiere separate în `docs/`: agenții acelea nu rulează build, teste sau servere și nu ating codul.

1. Marchezi task-ul `în lucru`.
2. Pornești un `apa-constructor` nou cu numărul task-ului și notele utile din task-urile anterioare. Aștepți să termine.
3. Pornești un `apa-verificator` nou cu numărul task-ului și raportul constructorului. Aștepți verdictul.
4. `VERDICT: RESPINS`: trimiți lista completă de probleme aceluiași constructor prin `SendMessage`, apoi ceri reverificarea aceluiași verificator, tot prin `SendMessage`. Repeți.
5. `VERDICT: ACCEPTAT`: scrii în `docs/progres.md` starea, numărul de runde, deciziile importante și sugestiile rămase. Treci la următorul.

Un verdict lipsă sau neclar nu înseamnă acceptat: îl ceri din nou.

Dacă un agent nu mai poate fi continuat, pornești unul nou de același tip și îi dai contextul necesar. Dacă tipurile `apa-constructor` și `apa-verificator` nu apar în listă, folosești `general-purpose` și îi ceri să citească și să respecte fișierul din `.claude/agents/`.

## Verificare ușoară (cerută de utilizator, de la Task 10 încolo)

Scopul este consum mai mic de tokeni. Verificarea completă rămâne numai la Task 15, 16, 23 și 24. La celelalte, îi spui verificatorului în cererea de verificare:

- verifică doar criteriul „Gata când”, designul și ce a schimbat constructorul; nu reface `npm test` și build-ul dacă raportul constructorului le arată trecute și nimic nu pare îndoielnic;
- capturi puține (360 și 1440, plus ce e neapărat necesar), raport scurt;
- respinge doar pentru ceva stricat, o problemă de siguranță sau un defect de design vizibil; restul se notează în `docs/progres.md` pentru final.

La o reverificare se uită numai la punctele respinse. Unde o verificare ușoară nu poate porni site-ul fără build, folosește build-ul într-o copie izolată, fără suita de teste.

## Când nu iese

- După 3 respingeri la același task, pornești un constructor nou, cu lista problemelor și ce s-a încercat deja.
- După 6 respingeri, marchezi task-ul `blocat`, notezi problemele rămase în `docs/progres.md` și continui cu următorul task care se poate face fără el. La final revii o dată la task-urile blocate, cu un constructor nou, și raportezi ce a rămas nerezolvat. Nu îl marchezi acceptat.
- Dacă agenții se contrazic, citești cerința din `PROMPT.md` și codul, decizi și notezi motivul. Nu relaxezi cerința.

## Fără opriri

Utilizatorul a cerut ca totul să meargă fără intervenția lui. Nu te oprești să întrebi: la orice decizie deschisă aplici varianta recomandată și o notezi. Ce cere conturi, plăți, deploy, DNS, mesaje reale sau ștergeri ireversibile nu se execută: construiești tot ce se poate local și treci pasul în `docs/de-facut-de-proprietar.md`. Dacă un agent se oprește din cauza unei limite sau a unei erori, îl reiei.

Commit-urile se fac doar dacă utilizatorul le-a cerut. Dacă da: unul după fiecare task acceptat, pe o ramură de lucru, fără push.

## Mesaje către utilizator

După fiecare task acceptat, scrii în română 2-4 rânduri: ce există acum, câte runde au fost, ce urmează și ce trebuie să ofere proprietarul. La final, rezumatul complet, inclusiv ce nu a putut fi verificat, apoi pasul de feedback Next.js din `AGENTS.md`, o singură dată.
