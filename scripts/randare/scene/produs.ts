/**
 * Fotografiile de produs: aceeași lumină, același unghi, același obiectiv;
 * fond deschis albăstrui, produsul așezat într-o peliculă de apă, cu umbra lui
 * de contact dedesubt.
 */
import { BufferAttribute, Group, Mesh, MeshPhysicalMaterial, PlaneGeometry, Scene, type Color } from "three";
import { PhysicalCamera } from "three-gpu-pathtracer/src/objects/PhysicalCamera.js";
import { geometrieApa, inaltimeApa } from "../../../lib/3d/apa";
import { creeazaBidon, raportEticheta } from "../../../lib/3d/bidon";
import { eticheta } from "../../../lib/3d/eticheta";
import { apa, culoare } from "../../../lib/3d/materiale";
import { creeazaBax, creeazaPahar, creeazaSticla, raportEtichetaSticla } from "../../../lib/3d/sticla";
import { cer } from "./cer";
import { textEticheta } from "./texte";

type Compozitie = {
  obiecte: Group[];
  /** Înălțimea cadrului la distanța produsului, în decimetri. */
  cadru?: number;
  /** Cota din mijlocul cadrului. */
  centru?: number;
  /** Poziția orizontală a produsului în cadru: -0,5 stânga, 0,5 dreapta. */
  deplasare?: number;
  /** Razele de la care pornesc undele. */
  baza?: { x: number; raza: number }[];
  /** Fond mai închis, pentru obiectele din sticlă goală. */
  fond?: Color;
};

const la = (grup: Group, x: number, z = 0, rotire = 0) => {
  grup.position.set(x, 0, z);
  grup.rotation.y = rotire;
  return grup;
};

const bidon = (samanta = 11) => creeazaBidon({ textura: eticheta(textEticheta("9 L"), raportEticheta), samanta });
const eticheta15 = () => eticheta(textEticheta("1,5 L"), raportEtichetaSticla("1.5"));
/** Un bax pus la locul lui, cu etichetele întoarse spre cameră. */
const bax = (x: number, z: number, rotire: number, samanta = 91) => la(creeazaBax(eticheta15(), samanta, -rotire), x, z, rotire);

const compozitii: Record<string, () => Compozitie> = {
  "produs-bidon": () => ({ obiecte: [la(bidon(), 0, 0, -0.1)], cadru: 5.35, centru: 2.2, baza: [{ x: 0, raza: 1.15 }] }),
  "produs-bidon-pahar": () => ({
    obiecte: [la(bidon(23), -0.45, -0.2, -0.1), la(creeazaPahar(), 1.15, 0.75)],
    cadru: 5.55,
    centru: 2.2,
    baza: [
      { x: -0.45, raza: 1.15 },
      { x: 1.15, raza: 0.45 },
    ],
  }),
  "produs-bax": () => ({ obiecte: [bax(0, 0, -0.38)], cadru: 5.1, centru: 1.85, baza: [{ x: 0, raza: 1.7 }] }),
  "produs-sticla-05": () => ({
    cadru: 3.05,
    centru: 1.17,
    obiecte: [
      la(
        creeazaSticla({ format: "0.5", textura: eticheta(textEticheta("0,5 L"), raportEtichetaSticla("0.5")), carbogazoasa: true }),
        0,
        0,
        -0.1,
      ),
    ],
    baza: [{ x: 0, raza: 0.45 }],
  }),
  "produs-sticla-15": () => ({
    cadru: 4.15,
    centru: 1.66,
    obiecte: [la(creeazaSticla({ format: "1.5", textura: eticheta15(), samanta: 41 }), 0, 0, -0.1)],
    baza: [{ x: 0, raza: 0.55 }],
  }),
  // unul lângă altul: nimic nu se vede prin bidon și nicio etichetă nu e acoperită
  "oferta-birou": () => ({
    obiecte: [bax(-2.4, -0.3, 0.24), bax(2.4, -0.5, -0.2, 57), la(bidon(37), 0, 0.5, -0.15)],
    // margini largi: cardul de ofertă decupează după înălțimea textului
    cadru: 7.1,
    centru: 2.05,
    baza: [
      { x: -2.4, raza: 1.7 },
      { x: 0, raza: 1.2 },
    ],
  }),
  "oferta-bidoane": () => ({
    obiecte: [la(bidon(53), -1.15, -0.55, 0.35), la(bidon(), 1.05, 0.45, -0.3)],
    cadru: 6.6,
    centru: 2.2,
    baza: [
      { x: -1.15, raza: 1.15 },
      { x: 1.05, raza: 1.15 },
    ],
  }),
  // al doilea bax stă mai în față și întors puțin invers: altă siluetă, fără mânere suprapuse
  "banner-bax": () => ({
    obiecte: [bax(-1.6, -0.35, 0.2), bax(1.65, 0.3, -0.34, 73)],
    cadru: 5.6,
    centru: 1.95,
    deplasare: 0.22,
    baza: [
      { x: -1.6, raza: 1.7 },
      { x: 1.65, raza: 1.6 },
    ],
  }),
  "pahar-gol": () => ({
    obiecte: [creeazaPahar({ plin: 0, condens: 0 })],
    cadru: 1.55,
    centru: 0.63,
    fond: culoare("apa"),
    baza: [{ x: 0, raza: 0.45 }],
  }),
};

const treapta = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Distanța de la un punct la urma unui obiect (dreptunghi rotunjit, rotit). */
function departare(obiect: Group, x: number, z: number): number {
  const [a, b, r] = obiect.userData.talpa as [number, number, number];
  const dx = x - obiect.position.x;
  const dz = z - obiect.position.z;
  const cos = Math.cos(obiect.rotation.y);
  const sin = Math.sin(obiect.rotation.y);
  const u = Math.abs(dx * cos - dz * sin) - (a - r);
  const v = Math.abs(dx * sin + dz * cos) - (b - r);
  return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
}

/**
 * Piatra netedă, deschisă, de sub pelicula de apă, cu umbrele coapte în ea:
 * densă la contact și una mai lungă, moale, în partea opusă luminii.
 */
function pardoseala(obiecte: Group[], material: MeshPhysicalMaterial): Mesh {
  const geometrie = new PlaneGeometry(26, 26, 640, 640);
  geometrie.rotateX(-Math.PI / 2);
  const pozitii = geometrie.getAttribute("position") as BufferAttribute;
  const culori = new Float32Array(pozitii.count * 3);
  for (let i = 0; i < pozitii.count; i++) {
    const x = pozitii.getX(i);
    const z = pozitii.getZ(i);
    let lumina = 1;
    for (const obiect of obiecte) {
      const aproape = departare(obiect, x, z);
      const umbra = departare(obiect, x + 0.55, z - 0.45);
      lumina *= (1 - 0.74 * (1 - treapta(-0.02, 0.45, aproape))) * (1 - 0.38 * (1 - treapta(-0.3, 1.2, umbra)));
    }
    culori.fill(lumina, i * 3, i * 3 + 3);
  }
  geometrie.setAttribute("color", new BufferAttribute(culori, 3));
  const cuUmbre = material.clone();
  cuUmbre.vertexColors = true;
  const mesh = new Mesh(geometrie, cuUmbre);
  mesh.position.y = -0.085;
  return mesh;
}

export const esteProdus = (scena: string) => scena in compozitii;

export async function produs(scena: string, raport: number) {
  const { obiecte, cadru = 5.8, centru = 2.12, deplasare = 0, baza = [], fond: culoareFond } = compozitii[scena]();
  const scene = new Scene();
  scene.add(...obiecte);

  const suprafata = inaltimeApa({
    vant: 0.0016,
    inele: baza.map(({ x, raza }) => ({ x, z: 0, raza: raza + 0.05, amplitudine: 0.009, lungime: 0.3, intindere: 0.7 })),
  });
  // baza stă puțin sub luciul apei: se vede că produsul e așezat, nu plutește
  const film = new Mesh(geometrieApa((x, z) => suprafata(x, z) + 0.01, { pasMinim: 0.02 }), apa(6));
  scene.add(film);

  const piatra = new MeshPhysicalMaterial({ color: culoare("spuma", 0.15), roughness: 0.8 });
  const departe = new Mesh(new PlaneGeometry(2000, 2000), piatra);
  departe.rotation.x = -Math.PI / 2;
  departe.position.y = -0.095;
  scene.add(departe, pardoseala(obiecte, piatra));

  const mediu = await cer({
    soare: { azimut: 62, inaltime: 38, tarie: 16, raza: 5 },
    foto: 0,
    // studio albăstrui: destul de colorat la orizont ca plasticul limpede să se desprindă
    culori: [culoareFond ?? culoare("apa-lumina"), culoare("apa-pal", 0.25), culoare("apa-lumina", 0.45)],
    orizont: 0.98,
    zenit: 0.82,
    panouri: [
      { azimut: -135, inaltime: 28, latime: 26, adancime: 32, tarie: 2.3, moale: 16 },
      { azimut: 108, inaltime: 18, latime: 5, adancime: 34, tarie: 3.6, moale: 3 },
      { azimut: -96, inaltime: 16, latime: 4, adancime: 30, tarie: 2.6, moale: 3 },
      // steagurile întunecate dau contur plasticului transparent pe fond deschis
      { azimut: 52, inaltime: 6, latime: 17, adancime: 26, tarie: 0.07, moale: 6 },
      { azimut: -50, inaltime: 6, latime: 17, adancime: 26, tarie: 0.08, moale: 6 },
      { azimut: 180, inaltime: 2, latime: 16, adancime: 10, tarie: 0.45, moale: 8 },
    ],
  });
  scene.environment = mediu;
  scene.background = mediu;

  const distanta = 30;
  const fov = (2 * Math.atan(cadru / 2 / distanta) * 180) / Math.PI;
  const camera = new PhysicalCamera(fov, raport, 0.5, 4000);
  const inclinare = 8 * (Math.PI / 180);
  camera.position.set(-deplasare * cadru * raport, centru + Math.tan(inclinare) * distanta, distanta);
  camera.rotation.set(-inclinare, 0, 0);
  camera.updateMatrixWorld();
  camera.focusDistance = distanta / Math.cos(inclinare) - 0.6;
  camera.bokehSize = 190;
  camera.apertureBlades = 9;

  return { scene, camera, expunere: 0.97 };
}
