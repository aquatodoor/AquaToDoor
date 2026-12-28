/**
 * Bidonul de 9 L: perete de PET cu nervuri și umeri canelați, apă în interior,
 * etichetă, capac, mâner și condens. Unitatea de măsură este decimetrul
 * (diametru 2,06, înălțime 4,1), iar baza stă la y = 0.
 */
import {
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Texture,
} from "three";
import { apa, pet, picatura, plastic } from "./materiale";
import { picaturi } from "./picaturi";
import { neted, nervura, rotatie, type Punct } from "./rotatie";

const profil: Punct[] = [
  [0, 0.15],
  [0.4, 0.11],
  [0.66, 0.02],
  [0.84, 0],
  [0.97, 0.06],
  [1.025, 0.2],
  [1.03, 0.45],
  [1.03, 0.9],
  [1.025, 1.5],
  [1.025, 2.1],
  [1.03, 2.55],
  [1.03, 2.78],
  [1.0, 2.96],
  [0.9, 3.14],
  [0.72, 3.31],
  [0.5, 3.44],
  [0.33, 3.53],
  [0.255, 3.6],
  [0.235, 3.66],
  [0.232, 3.74],
  [0.228, 3.98],
];

/** Zona etichetei, ușor adâncită. */
const ETICHETA = { jos: 1.22, sus: 2.12, raza: 1.02 };

function razaCorp(r: number, y: number, unghi: number): number {
  let raza = r;
  for (const centru of [0.46, 0.64, 0.82, 1.0]) raza -= nervura(y, centru, 0.032, 0.038);
  for (const centru of [2.34, 2.52]) raza -= nervura(y, centru, 0.036, 0.032);
  if (y > ETICHETA.jos - 0.04 && y < ETICHETA.sus + 0.04) raza = Math.min(raza, ETICHETA.raza);
  // canelurile umerilor
  const fereastra = Math.exp(-(((y - 3.05) / 0.2) ** 2));
  raza *= 1 - 0.035 * fereastra * Math.cos(unghi * 6) ** 8;
  return raza;
}

/** Profilul apei: peretele, retras cu `spatiu`, până la nivelul de umplere. */
function profilApa(corp: Punct[], nivel: number, spatiu: number): Punct[] {
  const puncte: Punct[] = corp
    .filter(([, y]) => y < nivel)
    .map(([r, y]) => [Math.max(0, r - spatiu), Math.max(y, 0.02) + (y < 0.3 ? spatiu : 0)]);
  const razaSus = puncte.at(-1)![0];
  // meniscul: apa urcă puțin pe perete
  return [...puncte, [razaSus, nivel], [razaSus * 0.96, nivel - 0.012], [razaSus * 0.5, nivel - 0.014], [0, nivel - 0.014]];
}

function maner(): Group {
  const grup = new Group();
  const material = plastic("primary");

  const inel = new Mesh(new TorusGeometry(0.262, 0.034, 20, 120), material);
  inel.rotation.x = Math.PI / 2;
  inel.position.y = 3.69;
  grup.add(inel);

  // toarta: o bandă arcuită prinsă de colier, rabatată spre spate
  const arc = new CatmullRomCurve3(
    [
      [-0.27, 0],
      [-0.5, 0.2],
      [-0.55, 0.5],
      [-0.34, 0.7],
      [0, 0.74],
      [0.34, 0.7],
      [0.55, 0.5],
      [0.5, 0.2],
      [0.27, 0],
    ].map(([x, y]) => new Vector3(x, y, 0)),
  );
  const banda = new TubeGeometry(arc, 160, 0.052, 20, false);
  banda.scale(1, 1, 1.9);
  const brat = new Group();
  brat.add(new Mesh(banda, material));
  brat.position.y = 3.69;
  grup.add(brat);
  grup.userData.brat = brat;
  return grup;
}

export function capac(raza = 0.268, inaltime = 0.24, y = 3.88): Group {
  const grup = new Group();
  const material = plastic("primary");
  const forma = neted(
    [
      [raza - 0.012, y],
      [raza, y + 0.03],
      [raza, y + inaltime * 0.6],
      [raza, y + inaltime - 0.035],
      [raza - 0.02, y + inaltime - 0.006],
      [raza * 0.7, y + inaltime],
      [raza * 0.35, y + inaltime + 0.002],
      [0, y + inaltime + 0.002],
    ],
    60,
  );
  grup.add(
    new Mesh(
      rotatie(forma, 420, (r, inaltimePunct, unghi) =>
        // zimții pentru prindere, numai pe lateral
        inaltimePunct < y + inaltime - 0.04 && r > raza - 0.015 ? r * (1 + 0.016 * Math.tanh(Math.sin(unghi * 64) * 3)) : r,
      ),
      material,
    ),
  );
  const siguranta = new Mesh(new CylinderGeometry(raza * 0.97, raza * 0.97, 0.06, 96, 1, true), material);
  siguranta.material = material;
  siguranta.position.y = y - 0.05;
  grup.add(siguranta);
  return grup;
}

export function creeazaBidon({
  textura,
  condens = 2600,
  samanta = 11,
}: {
  textura: Texture;
  /** Numărul de picături; 0 le scoate. */
  condens?: number;
  samanta?: number;
}): Group {
  const grup = new Group();
  grup.name = "bidon-9l";
  // urma pe suprafața pe care stă: jumătăți de laturi și raza colțurilor
  grup.userData.talpa = [0.98, 0.98, 0.98];
  const corp = neted(profil, 420);
  const geometrie = rotatie(corp, 200, razaCorp);
  grup.add(new Mesh(geometrie, pet()));

  grup.add(new Mesh(rotatie(profilApa(corp, 3.3, 0.016), 160, (r, y, u) => Math.min(r, razaCorp(r + 0.016, y, u) - 0.016)), apa(22)));

  const banda = new CylinderGeometry(ETICHETA.raza + 0.006, ETICHETA.raza + 0.006, ETICHETA.sus - ETICHETA.jos, 220, 1, true, -Math.PI);
  const hartie = new Mesh(banda, new MeshPhysicalMaterial({ map: textura, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.2, side: DoubleSide }));
  hartie.position.y = (ETICHETA.jos + ETICHETA.sus) / 2;
  grup.add(hartie);

  grup.add(capac());
  const prindere = maner();
  prindere.userData.brat.rotation.set(-0.85, 0.35, 0);
  grup.add(prindere);

  if (condens) {
    grup.add(
      new Mesh(
        picaturi(geometrie, {
          numar: condens,
          marime: 0.0105,
          samanta,
          accepta: (p) => p.y > 0.12 && p.y < 3.42 && !(p.y > ETICHETA.jos - 0.02 && p.y < ETICHETA.sus + 0.02),
        }),
        picatura(),
      ),
    );
  }
  return grup;
}

/** Raportul etichetei (lățime pe înălțime), pentru textură. */
export const raportEticheta = (2 * Math.PI * (ETICHETA.raza + 0.006)) / (ETICHETA.sus - ETICHETA.jos);
