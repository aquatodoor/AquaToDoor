/**
 * Condensul: mii de picături mici, turtite, așezate pe o suprafață. Mărimea
 * urmează o lege de putere (multe mărunte, puține mari), iar unele au dâre.
 */
import { BufferGeometry, Float32BufferAttribute, IcosahedronGeometry, Matrix4, Mesh, Vector3 } from "three";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { aleator, zgomot } from "./zgomot";

export function picaturi(
  suprafata: BufferGeometry,
  {
    numar,
    marime = 0.012,
    samanta = 7,
    accepta = () => true,
    dare = true,
  }: {
    numar: number;
    /** Raza tipică, în decimetri. */
    marime?: number;
    samanta?: number;
    accepta?: (punct: Vector3, normala: Vector3) => boolean;
    /** Picăturile mari lasă dâre pe pereții înclinați. */
    dare?: boolean;
  },
): BufferGeometry {
  const rand = aleator(samanta);
  // setRandomGenerator există în three, dar lipsește din tipuri
  const esantion = (new MeshSurfaceSampler(new Mesh(suprafata)) as MeshSurfaceSampler & {
    setRandomGenerator(aleator: () => number): MeshSurfaceSampler;
  })
    .setRandomGenerator(rand)
    .build();
  const baze = [2, 3].map((detaliu) => {
    const sfera = new IcosahedronGeometry(1, detaliu);
    sfera.deleteAttribute("uv");
    sfera.deleteAttribute("normal");
    const g = mergeVertices(sfera);
    g.computeVertexNormals();
    return g;
  });

  const punct = new Vector3();
  const normala = new Vector3();
  const jos = new Vector3();
  const lateral = new Vector3();
  const matrice = new Matrix4();
  const bucati: BufferGeometry[] = [];

  const pune = (p: Vector3, n: Vector3, r: number, lungire: number, rotire = 0) => {
    jos.set(0, -1, 0).addScaledVector(n, n.y);
    if (jos.lengthSq() < 1e-6) jos.set(1, 0, 0).addScaledVector(n, -n.x);
    jos.normalize().applyAxisAngle(n, rotire);
    lateral.crossVectors(jos, n).normalize();
    matrice.makeBasis(
      lateral.clone().multiplyScalar(r),
      jos.clone().multiplyScalar(r * lungire),
      n.clone().multiplyScalar(r * 0.55),
    );
    matrice.setPosition(p.clone().addScaledVector(n, r * 0.22));
    bucati.push(baze[r > marime * 1.4 ? 1 : 0].clone().applyMatrix4(matrice));
  };

  /** Firul ud: secțiune turtită, mai lată la picătură și pierdută la capăt. */
  const panglica = (puncte: Vector3[], n: Vector3, alaturi: Vector3, latime: number) => {
    const LATURI = 8;
    const pozitii: number[] = [];
    const indici: number[] = [];
    puncte.forEach((p, i) => {
      const t = i / (puncte.length - 1);
      const w = latime * (1 - 0.75 * t) * (1 + 0.3 * zgomot(i * 0.9, p.x * 7)) * Math.min(1, (1 - t) * 6 + 0.05);
      for (let j = 0; j < LATURI; j++) {
        const u = (j / LATURI) * Math.PI * 2;
        const v = p.clone().addScaledVector(alaturi, Math.cos(u) * w).addScaledVector(n, (Math.sin(u) + 0.6) * w * 0.28);
        pozitii.push(v.x, v.y, v.z);
      }
    });
    for (let i = 0; i < puncte.length - 1; i++) {
      for (let j = 0; j < LATURI; j++) {
        const a = i * LATURI + j;
        const b = i * LATURI + ((j + 1) % LATURI);
        indici.push(a, a + LATURI, b, b, a + LATURI, b + LATURI);
      }
    }
    const geometrie = new BufferGeometry();
    geometrie.setAttribute("position", new Float32BufferAttribute(pozitii, 3));
    geometrie.setIndex(indici);
    geometrie.computeVertexNormals();
    return geometrie;
  };

  /**
   * Urma lăsată de o picătură care a curs: fie un fir ud, șerpuit și subțiat
   * spre capăt, fie câțiva stropi rămași la pași și abateri inegale.
   */
  const dara = (start: Vector3, n: Vector3, r: number) => {
    const sus = new Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
    const alaturi = new Vector3().crossVectors(sus, n).normalize();
    const loc = start.clone();
    const fir = rand() < 0.2;
    let abatere = (rand() - 0.5) * 0.3;
    const pune2 = (marimea: number, lungire: number) => {
      if (accepta(loc, n)) pune(loc, n, marimea, lungire, (rand() - 0.5) * 0.3);
    };
    if (fir) {
      // o singură peliculă netedă: sfere suprapuse ar arăta ca o zgârietură
      const puncte = [loc.clone()];
      const pasi = 8 + Math.floor(rand() * 16);
      for (let k = 0; k < pasi; k++) {
        abatere = Math.max(-0.5, Math.min(0.5, abatere + (rand() - 0.5) * 0.45));
        loc.addScaledVector(sus, r * 0.55).addScaledVector(alaturi, abatere * r * 0.55);
        if (!accepta(loc, n)) break;
        puncte.push(loc.clone());
      }
      if (puncte.length > 3) bucati.push(panglica(puncte, n, alaturi, r * 0.42));
    } else {
      const cate = 1 + Math.floor(Math.pow(rand(), 1.3) * 4);
      loc.addScaledVector(sus, r * (0.6 + rand()));
      for (let k = 0; k < cate; k++) {
        const pas = r * (0.7 + Math.pow(rand(), 2) * 4.2);
        loc.addScaledVector(sus, pas).addScaledVector(alaturi, (rand() - 0.5) * r * 1.7);
        pune2(r * (0.12 + Math.pow(rand(), 2) * 0.42), 1 + rand() * 0.9);
      }
    }
  };

  let puse = 0;
  for (let incercari = 0; puse < numar && incercari < numar * 6; incercari++) {
    esantion.sample(punct, normala);
    if (Math.abs(normala.y) > 0.96 || !accepta(punct, normala)) continue;
    // condensul se adună în pete, nu uniform
    if (zgomot(punct.x * 2.3 + punct.z * 1.7, punct.y * 2.1) < rand() * 1.4 - 0.9) continue;
    const r = marime * (0.35 + Math.pow(rand(), 7) * 3.2);
    // picăturile nu sunt cercuri perfecte: alungite și înclinate diferit
    pune(punct, normala, r, 0.85 + rand() * 0.55, (rand() - 0.5) * (dare ? 0.5 : 6));
    puse++;
    if (dare && r > marime * 2.1 && Math.abs(normala.y) < 0.65 && rand() < 0.6) dara(punct, normala.clone(), r);
  }
  return mergeGeometries(bucati)!;
}
