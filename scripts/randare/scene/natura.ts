/** Piatra udă și fundul cu pietriș, din scanări și texturi CC0 (Poly Haven). */
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  PlaneGeometry,
  Raycaster,
  SRGBColorSpace,
  Vector3,
  type MeshStandardMaterial,
  type Object3D,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { SimplexNoise } from "three/addons/math/SimplexNoise.js";
import { caustice } from "../../../lib/3d/apa";
import { culoare } from "../../../lib/3d/materiale";
import { aleator, zgomot } from "../../../lib/3d/zgomot";

const gltf = new GLTFLoader();

/** Toate formele dintr-un model, fiecare centrată, cu baza la y = 0. */
export async function incarcaPietre(id: string): Promise<{ geometrie: BufferGeometry; material: MeshStandardMaterial; latime: number }[]> {
  const model = await gltf.loadAsync(`/cache/${id}/model.gltf`);
  const forme: { geometrie: BufferGeometry; material: MeshStandardMaterial; latime: number }[] = [];
  model.scene.updateMatrixWorld(true);
  model.scene.traverse((obiect: Object3D) => {
    const mesh = obiect as Mesh;
    if (!mesh.isMesh) return;
    const geometrie = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    geometrie.computeBoundingBox();
    const cutie = geometrie.boundingBox!;
    const centru = cutie.getCenter(new Vector3());
    geometrie.translate(-centru.x, -cutie.min.y, -centru.z);
    geometrie.computeBoundingBox();
    const marime = geometrie.boundingBox!.getSize(new Vector3());
    forme.push({ geometrie, material: mesh.material as MeshStandardMaterial, latime: Math.max(marime.x, marime.z) });
  });
  return forme;
}

/** Piatra udă: mai închisă, mai rece, cu o peliculă de apă (clearcoat). */
export function udata(sursa: MeshStandardMaterial, { ton = 0.82, rece = 0.35, luciu = 0.035 } = {}): MeshPhysicalMaterial {
  return new MeshPhysicalMaterial({
    map: sursa.map,
    normalMap: sursa.normalMap,
    normalScale: sursa.normalScale,
    roughnessMap: sursa.roughnessMap,
    color: culoare("piatra", 0.3).lerp(culoare("apa-pal"), rece).multiplyScalar(ton),
    roughness: 0.55,
    metalness: 0,
    ior: 1.4,
    clearcoat: 0.8,
    clearcoatRoughness: luciu,
    clearcoatNormalMap: sursa.normalMap,
    clearcoatNormalScale: sursa.normalScale.clone().multiplyScalar(0.25),
  });
}

/** Așază o formă la mărimea și locul dorit. */
export function piatra(
  forma: { geometrie: BufferGeometry; latime: number },
  material: MeshPhysicalMaterial,
  { latime, x = 0, y = 0, z = 0, rotire = 0, turtire = 1 }: { latime: number; x?: number; y?: number; z?: number; rotire?: number; turtire?: number },
): Mesh {
  const mesh = new Mesh(forma.geometrie, material);
  const s = latime / forma.latime;
  mesh.scale.set(s, s * turtire, s);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotire;
  mesh.updateMatrixWorld(true);
  return mesh;
}

/** Cota feței de sus a unui obiect, în punctul (x, z) și în jurul lui. */
export function cotaSus(obiect: Mesh, x: number, z: number, raza = 0): number {
  const raycaster = new Raycaster();
  const jos = new Vector3(0, -1, 0);
  let sus = -Infinity;
  for (let i = 0; i < (raza ? 24 : 1); i++) {
    const r = raza ? raza * (i % 3 === 0 ? 0.4 : 0.85) : 0;
    const u = (i / 24) * Math.PI * 2;
    raycaster.set(new Vector3(x + Math.cos(u) * r, 50, z + Math.sin(u) * r), jos);
    const lovit = raycaster.intersectObject(obiect, false)[0];
    if (lovit) sus = Math.max(sus, lovit.point.y);
  }
  return sus;
}

const treapta = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Face loc plat în vârful pietrei, ca recipientul să stea așezat, nu în
 * echilibru, și coace în culoare umbra densă de la contact. Întoarce cota locului.
 */
export function aseaza(
  obiect: Mesh,
  { raza = 1.15, contact = 0.92, umbra = [-0.14, 0.2] }: { raza?: number; contact?: number; umbra?: [number, number] } = {},
): number {
  const cota = cotaSus(obiect, 0, 0, 0.8) - 0.09;
  const geometrie = obiect.geometry.clone();
  const pozitii = geometrie.getAttribute("position") as BufferAttribute;
  const culori = new Float32Array(pozitii.count * 3).fill(1);
  const inversa = obiect.matrixWorld.clone().invert();
  const p = new Vector3();
  const mutate: number[] = [];
  for (let i = 0; i < pozitii.count; i++) {
    p.fromBufferAttribute(pozitii, i).applyMatrix4(obiect.matrixWorld);
    const r = Math.hypot(p.x, p.z) + zgomot(p.x * 2.2, p.z * 2.2) * 0.14;
    const sus = treapta(cota - 0.6, cota - 0.3, p.y);
    const w = (1 - treapta(raza, raza + 0.4, r)) * sus;
    if (w > 0) {
      const tinta = cota + zgomot(p.x * 7, p.z * 7) * 0.006;
      p.y += (tinta - p.y) * w;
      mutate.push(i);
    }
    // ocluzia: aproape neagră sub margine, apoi se stinge, mai lungă dinspre soare în afară
    const d = Math.hypot(p.x - umbra[0], p.z - umbra[1]);
    const umbrire = 1 - (0.6 * (1 - treapta(contact, contact + 0.8, d)) + 0.4 * (1 - treapta(0.05, 0.3, Math.abs(Math.hypot(p.x, p.z) - contact)))) * sus;
    culori.fill(Math.max(0.08, umbrire), i * 3, i * 3 + 3);
    p.applyMatrix4(inversa);
    pozitii.setXYZ(i, p.x, p.y, p.z);
  }
  const vechi = geometrie.getAttribute("normal").clone() as BufferAttribute;
  geometrie.computeVertexNormals();
  const noi = geometrie.getAttribute("normal") as BufferAttribute;
  const schimbate = new Set(mutate);
  for (let i = 0; i < pozitii.count; i++) if (!schimbate.has(i)) noi.setXYZ(i, vechi.getX(i), vechi.getY(i), vechi.getZ(i));
  geometrie.deleteAttribute("tangent");
  geometrie.setAttribute("color", new BufferAttribute(culori, 3));
  obiect.geometry = geometrie;
  (obiect.material as MeshPhysicalMaterial).vertexColors = true;
  return cota;
}

const imagine = (url: string) =>
  new Promise<HTMLImageElement>((gata, esec) => {
    const img = new Image();
    img.onload = () => gata(img);
    img.onerror = esec;
    img.src = url;
  });

/**
 * Acoperă o pânză cu textura așezată la întâmplare (rotită, oglindită, apoi
 * petice rotunde cu margini moi), ca să nu se vadă nicio dală repetată.
 */
function presara(sursa: CanvasImageSource, marime: number, dalaPx: number, samanta: number): CanvasRenderingContext2D {
  const rand = aleator(samanta);
  const panza = document.createElement("canvas");
  panza.width = panza.height = marime;
  const g = panza.getContext("2d", { willReadFrequently: true })!;
  const petic = document.createElement("canvas");
  petic.width = petic.height = Math.ceil(dalaPx);
  const pg = petic.getContext("2d")!;
  const estompa = pg.createRadialGradient(dalaPx / 2, dalaPx / 2, dalaPx * 0.2, dalaPx / 2, dalaPx / 2, dalaPx / 2);
  // din mască contează numai opacitatea, nu culoarea
  estompa.addColorStop(0, culoare("ink").getStyle());
  estompa.addColorStop(1, "transparent");

  const pune = (tinta: CanvasRenderingContext2D, x: number, y: number, latura: number) => {
    tinta.save();
    tinta.translate(x, y);
    tinta.rotate((Math.floor(rand() * 4) * Math.PI) / 2);
    tinta.scale(rand() < 0.5 ? -1 : 1, 1);
    tinta.drawImage(sursa, -latura / 2, -latura / 2, latura, latura);
    tinta.restore();
  };

  for (let x = dalaPx / 2; x < marime + dalaPx / 2; x += dalaPx) {
    for (let y = dalaPx / 2; y < marime + dalaPx / 2; y += dalaPx) pune(g, x, y, dalaPx + 2);
  }
  const cate = Math.round((marime / dalaPx) ** 2 * 3.2);
  for (let i = 0; i < cate; i++) {
    pg.globalCompositeOperation = "source-over";
    pune(pg, dalaPx / 2, dalaPx / 2, dalaPx);
    pg.globalCompositeOperation = "destination-in";
    pg.fillStyle = estompa;
    pg.fillRect(0, 0, petic.width, petic.height);
    g.drawImage(petic, rand() * marime - dalaPx / 2, rand() * marime - dalaPx / 2);
  }
  return g;
}

/** O suprafață frământată, fără direcții: din ea ies caustice în rețea neregulată. */
function framantare(samanta: number) {
  const simplex = new SimplexNoise({ random: aleator(samanta) });
  return (x: number, z: number) => {
    const u = x + 0.3 * simplex.noise(x * 0.7 + 11, z * 0.7);
    const v = z + 0.3 * simplex.noise(x * 0.7, z * 0.7 - 5);
    return 0.021 * simplex.noise(u * 1.15, v * 1.3) + 0.007 * simplex.noise(u * 2.6 + 3, v * 2.6);
  };
}

/**
 * Fundul apei: pietriș de râu cu relief și lumina frântă de valuri arsă în
 * culoare (path tracingul nu o poate converge). Spre depărtare se topește
 * într-un ton uniform, ca să nu se vadă unde se termină.
 */
export async function fund({ soare, adancime = 0.7, plat = false }: { soare: Vector3; adancime?: number; plat?: boolean }): Promise<Group> {
  const id = "ganges_river_pebbles";
  const [difuz, relief] = await Promise.all([imagine(`/cache/${id}/diffuse.jpg`), imagine(`/cache/${id}/disp.jpg`)]);
  const latura = 44;
  const dala = 4.4;
  const luminat = 30;

  const marime = 4096;
  const g = presara(difuz, marime, (dala / latura) * marime, 17);
  const lumina = caustice(framantare(29), { soare, adancime, latura: luminat, rezolutie: 1536 });
  const pixeli = g.getImageData(0, 0, marime, marime);
  const p = pixeli.data;
  const nisip = culoare("nisip").convertLinearToSRGB();
  const acvatic = culoare("apa-lumina").convertLinearToSRGB();
  const amestec = [nisip.r, nisip.g, nisip.b].map((n, i) => (n * 0.34 + [acvatic.r, acvatic.g, acvatic.b][i] * 0.22) * 255);
  // tonul din depărtare: media pietrișului luminat
  const medie = [0, 0, 0];
  let cate = 0;
  for (let i = 0; i < p.length; i += 4 * 997) {
    for (let k = 0; k < 3; k++) medie[k] += p[i + k] * 0.44 + amestec[k];
    cate++;
  }
  for (let k = 0; k < 3; k++) medie[k] = Math.min(255, (medie[k] / cate) * 1.08);

  const latime = 1536;
  for (let y = 0; y < marime; y++) {
    const lz = (y / marime - 0.5) * latura;
    for (let x = 0; x < marime; x++) {
      const lx = (x / marime - 0.5) * latura;
      let c = 1;
      const u = (lx / luminat + 0.5) * (latime - 1);
      const v = (lz / luminat + 0.5) * (latime - 1);
      if (u >= 0 && v >= 0 && u < latime - 1 && v < latime - 1) {
        const iu = Math.floor(u);
        const iv = Math.floor(v);
        const fu = u - iu;
        const fv = v - iv;
        const k = iv * latime + iu;
        c =
          lumina[k] * (1 - fu) * (1 - fv) + lumina[k + 1] * fu * (1 - fv) + lumina[k + latime] * (1 - fu) * fv + lumina[k + latime + 1] * fu * fv;
      }
      const departare = treapta(8, 19, Math.hypot(lx, lz));
      // fără caustice când lumina se pune la redare, ca să poată călători (scena animată)
      const factor = 0.84 + 0.19 * (plat ? 1 : Math.min(2.8, Math.pow(c, 1.4)));
      const i = (y * marime + x) * 4;
      for (let k = 0; k < 3; k++) {
        const aproape = (p[i + k] * 0.44 + amestec[k]) * factor;
        p[i + k] = Math.min(255, aproape + (medie[k] - aproape) * departare);
      }
    }
  }
  g.putImageData(pixeli, 0, 0);
  const textura = new CanvasTexture(g.canvas);
  textura.colorSpace = SRGBColorSpace;

  // relief real din harta de înălțime, presărată la fel
  const h = presara(relief, 1024, (dala / latura) * 1024, 17);
  const inalt = h.getImageData(0, 0, 1024, 1024).data;
  const segmente = 900;
  const geometrie = new PlaneGeometry(latura, latura, segmente, segmente);
  geometrie.rotateX(-Math.PI / 2);
  const pozitii = geometrie.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < pozitii.count; i++) {
    const x = pozitii.getX(i);
    const z = pozitii.getZ(i);
    const u = Math.min(1023, Math.floor((x / latura + 0.5) * 1024));
    const v = Math.min(1023, Math.floor((z / latura + 0.5) * 1024));
    const departare = Math.hypot(x, z);
    const piatraMica = (inalt[(v * 1024 + u) * 4] / 255 - 0.5) * 0.24 * (1 - treapta(8, 17, departare));
    const panta = -0.6 * treapta(9, 21, departare);
    pozitii.setY(i, -adancime + piatraMica + panta + zgomot(x * 0.55, z * 0.55) * 0.12 * (1 - treapta(8, 17, departare)));
  }
  geometrie.computeVertexNormals();

  const grup = new Group();
  grup.userData.lumina = { date: lumina, marime: 1536, latura: luminat };
  grup.add(new Mesh(geometrie, new MeshPhysicalMaterial({ map: textura, roughness: 0.75 })));
  const departe = new Mesh(
    new PlaneGeometry(2000, 2000),
    new MeshPhysicalMaterial({ color: new Color().setRGB(medie[0] / 255, medie[1] / 255, medie[2] / 255, SRGBColorSpace), roughness: 0.75 }),
  );
  departe.rotation.x = -Math.PI / 2;
  departe.position.y = -adancime - 0.75;
  grup.add(departe);
  return grup;
}
