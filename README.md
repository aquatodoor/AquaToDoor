# Magazin online de apă potabilă

Next.js (App Router), React, TypeScript, Tailwind CSS.

- `PROMPT.md`: cerințele, pe task-uri
- `docs/arhitectura.md`: deciziile tehnice
- `docs/de-facut-de-proprietar.md`: datele și conturile care lipsesc

## Pornire

Este nevoie de Node.js 22.18 sau mai nou.

```bash
npm install
cp .env.example .env.local
npm run dev
```

`npm run dev` pornește și baza de date locală. Dacă alt `next dev` al proiectului rulează deja, închide-l întâi (Next.js permite unul singur) sau lasă-l și pornește numai baza cu `npm run db:dev`.

## Comenzi

| Comandă | Ce face |
|---|---|
| `npm run dev` | aplicația, în dezvoltare |
| `npm run build`, `npm run start` | versiunea de producție |
| `npm run lint` | verificările statice, inclusiv culorile și contrastul |
| `npm run check:culori` | eșuează la culori scrise în afara `config/theme.ts` |
| `npm run check:contrast` | eșuează la perechi text/fundal sub WCAG AA |
| `npm test` | build, apoi testele Playwright pe producție (port 3210) și pe `next dev` (port 3211) |
| `npm run check:launch` | eșuează cât timp lipsesc date sau există date de test |
| `npm run capturi -- <url> <dosar> <căi>` | capturi la 360, 768 și 1440 px |

La prima folosire a Playwright: `npx playwright install chromium`.

Oprește `npm run dev` înainte de `npm test`: Next.js permite un singur server de dezvoltare pe proiect.

Testele pe `next dev` prind erorile pe care build-ul nu le vede.

Datele firmei se completează numai în `config/site.ts`, iar culorile numai în `config/theme.ts`. O culoare nouă se leagă și în `app/globals.css`, iar perechile ei text/fundal în `config/perechi.ts`.
