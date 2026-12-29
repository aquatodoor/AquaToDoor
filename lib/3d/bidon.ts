/**
 * Bidonul de 9 L: perete de PET cu nervuri și umeri canelați, apă în interior,
 * etichetă, capac, mâner și condens. Unitatea de măsură este decimetrul
 * (diametru 2,06, înălțime 4,1), iar baza stă la y = 0.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  Vector3,
  type Texture,
} from "three";
import { culoriSigla } from "../../config/sigla";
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

/** Toarta: o bandă lată cu muchii rotunjite, prinsă de colier și rabatată spre spate. */
function toarta(): BufferGeometry {
  const linie = new CatmullRomCurve3(
    [
      [-0.3, 0],
      [-0.44, 0.05],
      [-0.57, 0.2],
      [-0.6, 0.42],
      [-0.5, 0.62],
      [-0.28, 0.71],
      [0, 0.73],
      [0.28, 0.71],
      [0.5, 0.62],
      [0.6, 0.42],
      [0.57, 0.2],
      [0.44, 0.05],
      [0.3, 0],
    ].map(([x, y]) => new Vector3(x, y, 0)),
  );
  const PASI = 240;
  const CONTUR = 36;
  const rotunjit = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55;
  const pozitii = new Float32Array((PASI + 1) * CONTUR * 3);
  const indici: number[] = [];
  for (let i = 0; i <= PASI; i++) {
    const p = linie.getPoint(i / PASI);
    const d = linie.getTangent(i / PASI);
    // sus, unde se apucă, banda e mai lată și mai groasă
    const sus = p.y > 0.5 ? Math.exp(-((p.x / 0.3) ** 2)) : 0;
    // la prindere se îngustează cât colierul
    const capat = Math.min(1, Math.max(0, p.y / 0.18));
    for (let j = 0; j < CONTUR; j++) {
      const unghi = (j / CONTUR) * Math.PI * 2;
      const grosime = (0.026 + 0.012 * sus) * rotunjit(Math.sin(unghi));
      const latime = (0.032 + 0.043 * capat + 0.045 * sus) * rotunjit(Math.cos(unghi));
      pozitii.set([p.x - d.y * grosime, p.y + d.x * grosime, latime], (i * CONTUR + j) * 3);
      if (i === PASI) continue;
      const a = i * CONTUR + j;
      const b = i * CONTUR + ((j + 1) % CONTUR);
      indici.push(a, a + CONTUR, b, b, a + CONTUR, b + CONTUR);
    }
  }
  const geometrie = new BufferGeometry();
  geometrie.setAttribute("position", new BufferAttribute(pozitii, 3));
  // trasorul cere coordonate de textură la toate plasele
  geometrie.setAttribute("uv", new BufferAttribute(new Float32Array((PASI + 1) * CONTUR * 2), 2));
  geometrie.setIndex(indici);
  geometrie.computeVertexNormals();
  return geometrie;
}

/** Capacul cu zimți, inelul de siguranță prins cu puntițe și gulerul gâtului. */
function capac(): Group {
  const grup = new Group();
  const material = plastic(culoriSigla.capac);
  const RAZA = 0.27;
  const SUS = 0.25;
  const GAT = 0.232;
  // inelul de siguranță stă chiar pe colier
  const y = 3.8;
  const forma = neted(
    [
      [GAT - 0.004, y + 0.006],
      [RAZA - 0.016, y],
      [RAZA, y + 0.022],
      [RAZA, y + SUS * 0.5],
      [RAZA - 0.002, y + SUS - 0.045],
      [RAZA - 0.012, y + SUS - 0.016],
      [RAZA - 0.04, y + SUS],
      [RAZA * 0.6, y + SUS + 0.001],
      [RAZA * 0.3, y + SUS + 0.001],
      [0, y + SUS + 0.001],
    ],
    170,
  );
  grup.add(
    new Mesh(
      // zimții pentru prindere, numai pe lateral
      rotatie(forma, 720, (r, h, unghi) =>
        h > y + 0.035 && h < y + SUS - 0.045 && r > RAZA - 0.02 ? r * (1 + 0.013 * Math.tanh(Math.sin(unghi * 72) * 2.5)) : r,
      ),
      material,
    ),
  );
  const inel = neted(
    [
      [GAT + 0.006, y - 0.088],
      [RAZA - 0.014, y - 0.088],
      [RAZA - 0.002, y - 0.075],
      [RAZA - 0.001, y - 0.015],
      [RAZA - 0.006, y - 0.007],
      [GAT + 0.002, y - 0.007],
    ],
    60,
  );
  grup.add(new Mesh(rotatie(inel, 240), material));
  for (let k = 0; k < 10; k++) {
    const unghi = (k / 10) * Math.PI * 2 + 0.2;
    const punte = new Mesh(new BoxGeometry(0.02, 0.022, 0.02), material);
    punte.position.set((RAZA - 0.014) * Math.cos(unghi), y - 0.004, (RAZA - 0.014) * Math.sin(unghi));
    punte.rotation.y = -unghi;
    grup.add(punte);
  }
  const colier = neted(
    [
      [0.236, 3.655],
      [0.3, 3.652],
      [0.318, 3.668],
      [0.318, 3.69],
      [0.3, 3.704],
      [0.236, 3.704],
    ],
    50,
  );
  grup.add(new Mesh(rotatie(colier, 200), material));
  const brat = new Mesh(toarta(), material);
  brat.position.y = 3.68;
  brat.rotation.set(-0.62, 0.12, 0);
  grup.add(brat);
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
  const corp = neted(profil, 420);
  const geometrie = rotatie(corp, 200, razaCorp);
  grup.add(new Mesh(geometrie, pet()));

  grup.add(new Mesh(rotatie(profilApa(corp, 3.3, 0.016), 160, (r, y, u) => Math.min(r, razaCorp(r + 0.016, y, u) - 0.016)), apa(22)));

  const banda = new CylinderGeometry(ETICHETA.raza + 0.006, ETICHETA.raza + 0.006, ETICHETA.sus - ETICHETA.jos, 220, 1, true, -Math.PI);
  const hartie = new Mesh(banda, new MeshPhysicalMaterial({ map: textura, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.2, side: DoubleSide }));
  hartie.position.y = (ETICHETA.jos + ETICHETA.sus) / 2;
  grup.add(hartie);

  grup.add(capac());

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
