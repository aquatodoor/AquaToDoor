/**
 * Suprafața apei puțin adânci: vânt ușor, unde circulare în jurul pietrei și al
 * stropilor, plus causticele pe care aceeași suprafață le aruncă pe fund.
 */
import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { aleator, zgomot } from "./zgomot";

export type Inel = {
  x: number;
  z: number;
  /** De unde pornesc undele. */
  raza: number;
  amplitudine: number;
  lungime: number;
  /** Cât de departe se sting. */
  intindere: number;
};

export type Inaltime = (x: number, z: number) => number;

export function inaltimeApa({ inele = [], vant = 0.012, samanta = 3 }: { inele?: Inel[]; vant?: number; samanta?: number }): Inaltime {
  const rand = aleator(samanta);
  const valuri = Array.from({ length: 9 }, (_, i) => {
    // direcții apropiate de o direcție a vântului, lungimi tot mai scurte
    const unghi = 0.35 + (rand() - 0.5) * 2.4;
    const lungime = 2.6 * Math.pow(0.74, i) * (0.85 + rand() * 0.3);
    return { x: Math.cos(unghi), z: Math.sin(unghi), k: (Math.PI * 2) / lungime, faza: rand() * 6.28, a: lungime * 0.0042 };
  });

  return (x, z) => {
    const departare = Math.hypot(x, z);
    // apa se liniștește spre orizont, altfel detaliul devine granulație
    const stingere = 1 / (1 + (departare / 26) ** 2);
    const neregula = zgomot(x * 0.45, z * 0.45);
    let y = 0;
    for (const v of valuri) y += v.a * Math.sin((v.x * x + v.z * z) * v.k + v.faza + neregula * 1.8);
    y *= (vant / 0.012) * stingere;
    for (const inel of inele) {
      // undele nu sunt cercuri de compas: se strâmbă și se sting pe porțiuni
      const d =
        Math.hypot(x - inel.x, z - inel.z) + zgomot(x * 1.3, z * 1.3) * 0.16 + zgomot(x * 0.6 + 7, z * 0.6) * 0.22 - inel.raza;
      if (d < -0.3) continue;
      const portiuni = Math.max(0, 0.75 + 0.9 * zgomot(x * 0.9 + 3, z * 0.9 - 5));
      const tarie =
        inel.amplitudine * portiuni * Math.exp(-Math.max(0, d) / inel.intindere) * Math.min(1, Math.max(0, (d + 0.3) / 0.3));
      y += tarie * Math.sin((d / inel.lungime) * Math.PI * 2);
    }
    return y;
  };
}

/** Grilă polară: deasă lângă subiect, tot mai rară spre orizont. */
export function geometrieApa(inaltime: Inaltime, { pasMinim = 0.028, raza = 900, sectoare = 900 } = {}): BufferGeometry {
  const raze = [0];
  for (let r = pasMinim; r < raza; r += Math.max(pasMinim, r * ((Math.PI * 2) / sectoare) * 1.15)) raze.push(r);
  raze.push(raza);

  const pozitii = new Float32Array(raze.length * (sectoare + 1) * 3);
  for (let i = 0; i < raze.length; i++) {
    for (let j = 0; j <= sectoare; j++) {
      const u = ((j % sectoare) / sectoare) * Math.PI * 2;
      const x = raze[i] * Math.cos(u);
      const z = raze[i] * Math.sin(u);
      pozitii.set([x, inaltime(x, z), z], (i * (sectoare + 1) + j) * 3);
    }
  }
  const indici: number[] = [];
  for (let i = 0; i < raze.length - 1; i++) {
    for (let j = 0; j < sectoare; j++) {
      const a = i * (sectoare + 1) + j;
      const b = a + 1;
      const c = a + sectoare + 1;
      const d = c + 1;
      indici.push(a, b, c);
      if (raze[i] > 0) indici.push(b, d, c);
    }
  }
  const geometrie = new BufferGeometry();
  geometrie.setAttribute("position", new BufferAttribute(pozitii, 3));
  geometrie.setIndex(indici);
  geometrie.computeVertexNormals();
  return geometrie;
}

/**
 * Intensitatea luminii pe fundul plat de la `adancime`, pe un pătrat centrat cu
 * latura dată: fotonii coboară din soare și se refractă în suprafață. Media este 1.
 */
export function caustice(
  inaltime: Inaltime,
  { soare, adancime, latura, rezolutie = 1024 }: { soare: Vector3; adancime: number; latura: number; rezolutie?: number },
): Float32Array {
  const harta = new Float32Array(rezolutie * rezolutie);
  const fotoni = rezolutie * 2;
  const pas = latura / fotoni;
  const e = pas * 0.5;
  const incident = soare.clone().normalize().negate();
  const n = new Vector3();
  const r = new Vector3();
  const eta = 1 / 1.333;

  const trimite = (x: number, z: number, normala: Vector3, y: number) => {
    const cos = -normala.dot(incident);
    r.copy(incident)
      .multiplyScalar(eta)
      .addScaledVector(normala, eta * cos - Math.sqrt(1 - eta * eta * (1 - cos * cos)));
    const t = (-adancime - y) / r.y;
    return [x + r.x * t, z + r.z * t] as const;
  };

  // deplasarea medie (suprafață plată), ca modelul să cadă centrat
  const [dx, dz] = trimite(0, 0, n.set(0, 1, 0), 0);

  for (let i = 0; i < fotoni; i++) {
    for (let j = 0; j < fotoni; j++) {
      const x = (i + 0.5) * pas - latura / 2;
      const z = (j + 0.5) * pas - latura / 2;
      n.set(-(inaltime(x + e, z) - inaltime(x - e, z)) / (2 * e), 1, -(inaltime(x, z + e) - inaltime(x, z - e)) / (2 * e)).normalize();
      const [px, pz] = trimite(x, z, n, inaltime(x, z));
      const u = ((px - dx) / latura + 0.5) * rezolutie - 0.5;
      const v = ((pz - dz) / latura + 0.5) * rezolutie - 0.5;
      const iu = Math.floor(u);
      const iv = Math.floor(v);
      const fu = u - iu;
      const fv = v - iv;
      for (const [a, b, w] of [
        [iu, iv, (1 - fu) * (1 - fv)],
        [iu + 1, iv, fu * (1 - fv)],
        [iu, iv + 1, (1 - fu) * fv],
        [iu + 1, iv + 1, fu * fv],
      ]) {
        if (a >= 0 && b >= 0 && a < rezolutie && b < rezolutie) harta[b * rezolutie + a] += w;
      }
    }
  }
  const media = (fotoni * fotoni) / (rezolutie * rezolutie);
  for (let i = 0; i < harta.length; i++) harta[i] /= media;
  return harta;
}
