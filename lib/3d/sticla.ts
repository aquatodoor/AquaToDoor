/**
 * Sticlele mici de PET (0,5 L și 1,5 L), paharul și baxul de șase. Aceleași
 * materiale ca la bidon; unitatea este decimetrul, iar baza stă la y = 0.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  LinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { capac } from "./bidon";
import { apa, folie, pet, picatura, plastic, sticlaPahar } from "./materiale";
import { picaturi } from "./picaturi";
import { neted, nervura, rotatie, type Punct } from "./rotatie";
import { aleator, zgomot } from "./zgomot";

export type Format = "0.5" | "1.5";

const formate = {
  "1.5": { raza: 0.44, inaltime: 3.14, eticheta: [1.12, 1.72] as const, nivel: 2.76, condens: 900 },
  "0.5": { raza: 0.33, inaltime: 2.08, eticheta: [0.72, 1.18] as const, nivel: 1.78, condens: 550 },
};

function profilSticla({ raza: R, inaltime: H }: { raza: number; inaltime: number }): Punct[] {
  const gat = 0.135;
  return [
    [0, 0.08],
    [R * 0.45, 0.05],
    [R * 0.68, 0],
    [R * 0.9, 0.02],
    [R, 0.12],
    [R, H * 0.16],
    [R * 0.965, H * 0.32],
    [R * 0.94, H * 0.46],
    [R, H * 0.6],
    [R, H * 0.66],
    [R * 0.93, H * 0.73],
    [R * 0.7, H * 0.81],
    [R * 0.45, H * 0.87],
    [gat * 1.15, H * 0.905],
    [gat, H * 0.93],
    [gat, H],
  ];
}

/** Raportul etichetei (circumferință pe înălțime). */
export const raportEtichetaSticla = (format: Format) => {
  const { raza, eticheta } = formate[format];
  return (2 * Math.PI * raza * 0.97) / (eticheta[1] - eticheta[0]);
};

function bule(raza: number, nivel: number, samanta: number): BufferGeometry {
  const rand = aleator(samanta);
  const baza = new IcosahedronGeometry(1, 2);
  baza.deleteAttribute("uv");
  const lista = Array.from({ length: 260 }, () => {
    // bulele stau mai ales pe perete și urcă în șiraguri
    const u = rand() * Math.PI * 2;
    const r = raza * (rand() < 0.7 ? 0.9 : rand() * 0.85);
    const marime = 0.004 + Math.pow(rand(), 3) * 0.012;
    return baza.clone().scale(marime, marime, marime).translate(Math.cos(u) * r, 0.15 + rand() * (nivel - 0.25), Math.sin(u) * r);
  });
  return mergeGeometries(lista)!;
}

export function creeazaSticla({
  format,
  textura,
  condens,
  carbogazoasa = false,
  samanta = 5,
}: {
  format: Format;
  textura: Texture;
  condens?: number;
  carbogazoasa?: boolean;
  samanta?: number;
}): Group {
  const f = formate[format];
  const grup = new Group();
  grup.userData.talpa = [f.raza * 0.93, f.raza * 0.93, f.raza * 0.93];
  const profil = neted(profilSticla(f), 320);
  const [jos, sus] = f.eticheta;
  const raza = (r: number, y: number, unghi: number) => {
    let rezultat = r;
    for (const centru of [0.11, 0.16, 0.21]) rezultat -= nervura(y, f.inaltime * centru, 0.022, f.raza * 0.04);
    for (const centru of [0.62, 0.66]) rezultat -= nervura(y, f.inaltime * centru, 0.022, f.raza * 0.035);
    if (y > jos - 0.03 && y < sus + 0.03) rezultat = Math.min(rezultat, f.raza * 0.968);
    // baza „petaloidă” a sticlelor de apă carbogazoasă
    if (y < 0.22) rezultat *= 1 - 0.07 * (1 - y / 0.22) * Math.max(0, Math.cos(unghi * 5)) ** 3;
    return rezultat;
  };
  const geometrie = rotatie(profil, 160, raza);
  grup.add(new Mesh(geometrie, pet()));

  const spatiu = 0.012;
  const corpApa: Punct[] = profil.filter(([, y]) => y < f.nivel).map(([r, y]) => [Math.max(0, r - spatiu), Math.max(y, 0.02) + (y < 0.2 ? spatiu : 0)]);
  const razaSus = corpApa.at(-1)![0];
  corpApa.push([razaSus, f.nivel], [razaSus * 0.9, f.nivel - 0.008], [0, f.nivel - 0.008]);
  grup.add(new Mesh(rotatie(corpApa, 128, (r, y, u) => Math.min(r, raza(r + spatiu, y, u) - spatiu)), apa(22)));

  const banda = new CylinderGeometry(f.raza * 0.975, f.raza * 0.975, sus - jos, 160, 1, true, -Math.PI);
  const hartie = new Mesh(banda, new MeshPhysicalMaterial({ map: textura, roughness: 0.4, clearcoat: 0.3, clearcoatRoughness: 0.18, side: DoubleSide }));
  hartie.position.y = (jos + sus) / 2;
  grup.add(hartie);

  grup.add(capac(0.158, 0.17, f.inaltime - 0.06));

  if (carbogazoasa) grup.add(new Mesh(bule(f.raza - 0.04, f.nivel, samanta + 3), picatura()));
  const numar = condens ?? f.condens;
  if (numar) {
    grup.add(
      new Mesh(
        picaturi(geometrie, {
          numar,
          marime: 0.0078,
          samanta,
          accepta: (p) => p.y > 0.1 && p.y < f.inaltime * 0.9 && !(p.y > jos - 0.02 && p.y < sus + 0.02),
        }),
        picatura(),
      ),
    );
  }
  return grup;
}

/**
 * Conturul foliei pe verticală: (cota, cât iese din axa sticlelor de la
 * margine). Folia trage strâns peste cele șase sticle, deci urmează umerii lor.
 */
const PROFIL_FOLIE: Punct[] = [
  [0.008, 0.4],
  [0.035, 0.442],
  [0.13, 0.452],
  [1.1, 0.45],
  [2.07, 0.452],
  [2.2, 0.437],
  [2.3, 0.42],
  [2.43, 0.372],
  [2.54, 0.325],
  [2.63, 0.282],
  [2.69, 0.252],
  [2.72, 0.225],
];
const COTA_FOLIE = 2.722;

/**
 * Folia: un dreptunghi rotunjit (suma dintre dreptunghiul axelor sticlelor și
 * un cerc) ridicat pe profil, apoi închis deasupra printre gâturi.
 */
function geometrieFolie(a: number, b: number, rand: () => number): BufferGeometry {
  const PE_CONTUR = 420;
  const R = 0.452;
  // lungimile laturilor și ale colțurilor, ca punctele să rămână aliniate între cote
  const bucati = [2 * a, (Math.PI / 2) * R, 2 * b, (Math.PI / 2) * R, 2 * a, (Math.PI / 2) * R, 2 * b, (Math.PI / 2) * R];
  const perimetru = bucati.reduce((s, l) => s + l, 0);
  const contur = (t: number, raza: number): [number, number, number, number] => {
    let s = t * perimetru;
    let i = 0;
    while (s > bucati[i] && i < 7) s -= bucati[i++];
    const f = s / bucati[i];
    const colturi = [
      [-a, b],
      [a, b],
      [a, -b],
      [-a, -b],
    ];
    const unghiuri = [Math.PI / 2, 0, -Math.PI / 2, -Math.PI];
    if (i % 2 === 0) {
      // latură dreaptă: spate, dreapta, față, stânga
      const k = i / 2;
      const [x0, z0] = colturi[k];
      const [x1, z1] = colturi[(k + 1) % 4];
      const nx = Math.cos(unghiuri[k]);
      const nz = Math.sin(unghiuri[k]);
      return [x0 + (x1 - x0) * f + nx * raza, z0 + (z1 - z0) * f + nz * raza, nx, nz];
    }
    const k = (i - 1) / 2;
    const [x, z] = colturi[(k + 1) % 4];
    const u = unghiuri[k] - (Math.PI / 2) * f;
    return [x + Math.cos(u) * raza, z + Math.sin(u) * raza, Math.cos(u), Math.sin(u)];
  };

  const profil = neted(PROFIL_FOLIE, 90);
  const faza = rand() * 40;
  const inele: number[][] = [];
  // v = cota, pentru harta de claritate a foliei
  const uv: number[] = [];
  for (const [y, raza] of profil) {
    const inel: number[] = [];
    for (let j = 0; j < PE_CONTUR; j++) {
      const [x, z, nx, nz] = contur(j / PE_CONTUR, raza + 0.012);
      // cute: pliuri largi, riduri fine și câteva creste spre umeri
      const umar = Math.min(1, Math.max(0, (y - 1.9) / 0.5));
      const cuta =
        zgomot(j * 0.045 + faza, y * 3.1) * 0.007 +
        zgomot(j * 0.19 + faza, y * 13) * 0.004 +
        umar * Math.max(0, zgomot(j * 0.11 + faza, y * 1.7)) ** 2 * 0.045;
      inel.push(x + nx * cuta, y, z + nz * cuta);
      uv.push(j / PE_CONTUR, y / COTA_FOLIE);
    }
    inele.push(inel);
  }
  // capacul foliei: conturul de sus se strânge spre mijloc, ușor lăsat între gâturi
  const PE_CAPAC = 44;
  for (let i = 1; i <= PE_CAPAC; i++) {
    const s = 1 - (i / PE_CAPAC) * 0.985;
    const inel: number[] = [];
    for (let j = 0; j < PE_CONTUR; j++) {
      const [x, z] = contur(j / PE_CONTUR, PROFIL_FOLIE.at(-1)![1] + 0.012);
      const px = x * s;
      const pz = z * s;
      const y = COTA_FOLIE + zgomot(px * 5 + faza, pz * 5) * 0.022 + zgomot(px * 17, pz * 17 + faza) * 0.007;
      inel.push(px, y, pz);
      uv.push(j / PE_CONTUR, 1);
    }
    inele.push(inel);
  }

  const pozitii = new Float32Array(inele.flat());
  const indici: number[] = [];
  for (let i = 0; i < inele.length - 1; i++) {
    for (let j = 0; j < PE_CONTUR; j++) {
      const p = i * PE_CONTUR + j;
      const q = i * PE_CONTUR + ((j + 1) % PE_CONTUR);
      indici.push(p, q, p + PE_CONTUR, q, q + PE_CONTUR, p + PE_CONTUR);
    }
  }
  const geometrie = new BufferGeometry();
  geometrie.setAttribute("position", new BufferAttribute(pozitii, 3));
  geometrie.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  geometrie.setIndex(indici);
  geometrie.computeVertexNormals();
  return geometrie;
}

/**
 * Peste etichete folia stă întinsă și netedă: fără lacul de deasupra, aproape
 * fără asprime și cu reflexe slabe, ca eticheta să se citească la fel ca pe o
 * sticlă singură. Canalele sunt cele citite de materialul fizic: roșu = lac,
 * verde = asprime, alfa = tăria reflexului.
 */
function hartaClaritate() {
  const N = 256;
  const date = new Uint8Array(N * 4);
  const treapta = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const [jos, sus] = formate["1.5"].eticheta;
  for (let i = 0; i < N; i++) {
    const y = ((i + 0.5) / N) * COTA_FOLIE;
    const m = treapta(jos - 0.22, jos - 0.06, y) * (1 - treapta(sus + 0.06, sus + 0.24, y));
    date.set([255 * (1 - m), 255 * (1 - 0.9 * m), 0, 255 * (1 - 0.92 * m)], i * 4);
  }
  const harta = new DataTexture(date, 1, N);
  harta.magFilter = LinearFilter;
  harta.minFilter = LinearFilter;
  harta.needsUpdate = true;
  return harta;
}

/** Șase sticle de 1,5 L în folie termocontractibilă, cu mâner. */
export function creeazaBax(
  textura: Texture,
  samanta = 91,
  /** Cât se întorc sticlele în folie, ca etichetele să privească spre cameră. */
  intoarcere = 0,
): Group {
  const grup = new Group();
  const pas = 0.89;
  grup.userData.talpa = [pas + 0.42, pas / 2 + 0.42, 0.44];
  const rand = aleator(samanta);
  [-1, 0, 1].forEach((i) =>
    [-0.5, 0.5].forEach((j, n) => {
      const sticla = creeazaSticla({ format: "1.5", textura, condens: 0, samanta: samanta + i * 3 + n });
      sticla.position.set(i * pas, 0, j * pas);
      // eticheta are textul pe față și pe spate. La rândul din spate se întoarce cu 30 de grade
      // spre mijloc: partea care iese de după sticla din față rămâne fără text, deci nu se
      // citește o etichetă pe jumătate
      const abatere = (rand() - 0.5) * 0.3;
      sticla.rotation.y = intoarcere + (j < 0 ? -i * (Math.PI / 6) + abatere / 3 : abatere);
      grup.add(sticla);
    }),
  );

  const invelis = folie();
  invelis.transmission = 1;
  invelis.clearcoatMap = invelis.roughnessMap = invelis.specularIntensityMap = hartaClaritate();
  grup.add(new Mesh(geometrieFolie(pas, pas / 2, rand), invelis));
  const folia = folie();

  // marginea foliei în jurul fiecărui gât: prinde lumina
  for (const i of [-1, 0, 1]) {
    for (const j of [-0.5, 0.5]) {
      const margine = new Mesh(new TorusGeometry(0.212, 0.011, 10, 90), folia);
      margine.rotation.x = Math.PI / 2;
      margine.position.set(i * pas, COTA_FOLIE + 0.004, j * pas);
      grup.add(margine);
    }
  }

  // mânerul: bandă de plastic prinsă de folie, cu câte o ureche lipită la capete
  const inclinare = (rand() - 0.5) * 0.12;
  const sus = COTA_FOLIE + 0.014;
  const maner = new CatmullRomCurve3(
    // urcă prin golul dintre sticle și trece pe deasupra capacelor
    [
      [-0.78, sus, 0],
      [-0.62, sus + 0.004, 0],
      [-0.5, sus + 0.09, 0],
      [-0.44, 3.1, inclinare],
      [-0.33, 3.48, inclinare * 1.6],
      [0, 3.62, inclinare * 2],
      [0.33, 3.48, inclinare * 1.6],
      [0.44, 3.1, inclinare],
      [0.5, sus + 0.09, 0],
      [0.62, sus + 0.004, 0],
      [0.78, sus, 0],
    ].map(([x, y, z]) => new Vector3(x, y, z)),
    false,
    "centripetal",
  );
  const banda = new TubeGeometry(maner, 200, 0.017, 12, false);
  banda.scale(1, 1, 7);
  const material = plastic("primary");
  grup.add(new Mesh(banda, material));
  for (const x of [-0.72, 0.72]) {
    const ureche = new Mesh(new CylinderGeometry(1, 1, 0.012, 48), material);
    ureche.scale.set(0.17, 1, 0.16);
    ureche.position.set(x, sus - 0.004, 0);
    grup.add(ureche);
  }
  return grup;
}

/** Pahar cu apă: reperul de mărime din fotografiile de produs. */
export function creeazaPahar({ plin = 0.72, condens = 380 } = {}): Group {
  const grup = new Group();
  grup.userData.talpa = [0.31, 0.31, 0.31];
  const H = 1.22;
  const exterior = neted(
    [
      [0.3, 0],
      [0.33, 0.03],
      [0.345, 0.3],
      [0.39, H * 0.75],
      [0.41, H],
    ],
    80,
  );
  const perete: Punct[] = [
    [0, 0],
    ...exterior,
    [0.404, H + 0.008],
    [0.39, H],
    ...exterior
      .filter(([, y]) => y > 0.16)
      .reverse()
      .map(([r, y]): Punct => [r - 0.022, y]),
    [0.3, 0.14],
    [0, 0.14],
  ];
  const geometrie = rotatie(perete, 160);
  grup.add(new Mesh(geometrie, sticlaPahar()));
  if (plin) {
    const nivel = H * plin;
    const corp: Punct[] = [
      [0, 0.142],
      [0.298, 0.142],
      ...exterior.filter(([, y]) => y > 0.17 && y < nivel).map(([r, y]): Punct => [r - 0.0235, y]),
    ];
    const razaSus = corp.at(-1)![0];
    corp.push([razaSus, nivel], [razaSus * 0.94, nivel - 0.014], [0, nivel - 0.014]);
    grup.add(new Mesh(rotatie(corp, 160), apa(30)));
    if (condens) {
      grup.add(
        new Mesh(
          picaturi(rotatie(exterior, 120), { numar: condens, marime: 0.0065, samanta: 3, accepta: (p) => p.y > 0.08 && p.y < nivel }),
          picatura(),
        ),
      );
    }
  }
  return grup;
}
