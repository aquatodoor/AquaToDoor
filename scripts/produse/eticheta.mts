/**
 * Etichetele produselor, desfășurate: sigla pe față și pe spate, adresa site-ului
 * pe laterale, valurile și volumul jos. Le folosesc randările produselor
 * (scripts/produse/produs.py).
 */
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { conturNume, culoriSigla as c, definitii, semn } from "../../config/sigla.ts";
import { site } from "../../config/site.ts";

/** `raport`: circumferința împărțită la înălțimea etichetei. `text`: lățimea numelui, în înălțimi. */
const etichete = [
  { nume: "eticheta-9", volum: "9 L", raport: 7.16, text: 1.42 },
  { nume: "eticheta-15", volum: "1,5 L", raport: 4.47, text: 1 },
  { nume: "eticheta-05", volum: "0,5 L", raport: 4.37, text: 1 },
  { nume: "eticheta-025", volum: "0,25 L", raport: 4.58, text: 1 },
  { nume: "eticheta-033", volum: "0,33 L", raport: 4.51, text: 1 },
  { nume: "eticheta-075", volum: "0,75 L", raport: 4.18, text: 1 },
  { nume: "eticheta-1", volum: "1 L", raport: 4.15, text: 1 },
  { nume: "eticheta-2", volum: "2 L", raport: 4.14, text: 1 },
  { nume: "eticheta-6", volum: "6 L", raport: 7.16, text: 1.42 },
  { nume: "eticheta-19", volum: "19 L", raport: 8.42, text: 1.5 },
];

export const dosarEtichete = fileURLToPath(new URL("../../.date-locale/randare/etichete/", import.meta.url));

/** Înălțimea desenului; imaginea iese la dublu. */
const H = 1000;
/** Conturul numelui: unde începe, cât e de lat, pe ce linie stă. */
const NUME = { x: 1595, latime: 3330, baza: 675 };
const SEMN = { centru: 753, sus: 92, inaltime: 860 };

function svg({ volum, raport, text }: (typeof etichete)[number]) {
  const latime = Math.round(H * raport);
  const l = text * H;
  const scaraNume = l / NUME.latime;
  const scaraSemn = 355 / SEMN.inaltime;

  const fata = (x: number) => `<g transform="translate(${x} 0)">
<g transform="translate(${-SEMN.centru * scaraSemn} ${82 - SEMN.sus * scaraSemn}) scale(${scaraSemn})">${semn}</g>
<path fill="${c.text}" transform="translate(${-(NUME.x + NUME.latime / 2) * scaraNume} ${622 - NUME.baza * scaraNume}) scale(${scaraNume})" d="${conturNume}"/>
<text x="${l * 0.012}" y="712" font-size="${l * 0.062}" font-weight="600" letter-spacing="${l * 0.02}" fill="${c.textMic}">APĂ POTABILĂ</text>
<text y="958" font-size="176" font-weight="600" letter-spacing="-2" fill="${c.hartie}">${volum}</text></g>`;
  const lateral = (x: number) =>
    `<text x="${x}" y="560" font-size="58" font-weight="600" fill="${c.text}">${site.domeniu.principal}</text>` +
    `<text x="${x}" y="640" font-size="44" font-weight="500" fill="${c.textLateral}">livrare la ușă</text>`;

  // un număr întreg de valuri, ca desenul să se închidă în spate
  const val = (y: number, amplitudine: number, faza: number, culoare: string) => {
    const puncte = Array.from({ length: 201 }, (_, i) => {
      const u = i / 200;
      return `${(u * latime).toFixed(1)} ${(y + amplitudine * Math.sin(u * Math.PI * 2 * Math.round(raport) + faza)).toFixed(1)}`;
    });
    return `<path fill="${culoare}" d="M0 ${H}L${puncte.join("L")}V${H}Z"/>`;
  };

  return {
    latime,
    continut: `<svg xmlns="http://www.w3.org/2000/svg" width="${latime}" height="${H}" text-anchor="middle"><defs>${definitii}
<linearGradient id="apa" x2="0" y2="1"><stop stop-color="${c.valSus}"/><stop offset="1" stop-color="${c.valJos}"/></linearGradient>
<linearGradient id="hartie" x2="0" y2="1"><stop stop-color="${c.hartie}"/><stop offset=".7" stop-color="${c.hartieMijloc}"/><stop offset="1" stop-color="${c.hartieJos}"/></linearGradient></defs>
<rect width="${latime}" height="${H}" fill="url(#hartie)"/>
${val(748, 26, 0.6, c.valPal)}${val(772, 26, 1.5, c.valDeschis)}${val(795, 24, 2.3, "url(#apa)")}
${[latime / 2, 0, latime].map(fata).join("")}${[latime * 0.21, latime * 0.79].map(lateral).join("")}</svg>`,
  };
}

export async function deseneazaEtichete() {
  const font = await readFile(new URL("../../resurse/fonturi/montserrat-eticheta.ttf", import.meta.url), "base64");
  await mkdir(dosarEtichete, { recursive: true });
  const browser = await chromium.launch();
  try {
    await Promise.all(
      etichete.map(async (eticheta) => {
        const { latime, continut } = svg(eticheta);
        const page = await browser.newPage({ viewport: { width: latime, height: H }, deviceScaleFactor: 2 });
        await page.setContent(
          `<style>@font-face{font-family:Eticheta;src:url(data:font/ttf;base64,${font});font-weight:100 900}body{margin:0;font-family:Eticheta}svg{display:block}</style>${continut}`,
        );
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: join(dosarEtichete, `${eticheta.nume}.png`) });
      }),
    );
  } finally {
    await browser.close();
  }
  // pe dozator bidonul stă cu gâtul în jos, iar eticheta lui se citește drept
  await sharp(join(dosarEtichete, "eticheta-19.png")).rotate(180).toFile(join(dosarEtichete, "eticheta-19-intors.png"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await deseneazaEtichete();
