/**
 * Datele scenei animate, luate din aceeași scenă ca randarea statică: unde e
 * apă, unde e produs, unde apar stropi în fotografie și harta luminii de pe
 * fund. Nu se randează prin path tracing: măștile se desenează direct.
 */
import { Color, DoubleSide, LinearSRGBColorSpace, Mesh, MeshBasicMaterial, NoToneMapping, type Object3D, type Scene } from "three";
import type { PerspectiveCamera } from "three";
import { WebGPURenderer } from "three/webgpu";
import { HARTA_LUMINII } from "../../lib/3d/secventa";
import type { Cadere } from "../../lib/3d/strop";

export type Straturi = {
  baza: number;
  apa: Mesh;
  produs: Object3D[];
  /** Pentru fiecare grup de stropi, pânza și picăturile. */
  stropi: (readonly [Mesh, Mesh])[];
  /** Aduce stropii în starea de la un moment al simulării. */
  stropiLa: (moment: number, pas?: number) => void;
  caderi: Cadere[];
  /** x, z pentru fiecare grup de stropi. */
  centre: number[][];
  /** Intensitatea causticelor pe fund (media 1), pe un pătrat centrat cu latura dată. */
  lumina: { date: Float32Array; marime: number; latura: number };
};

const MARIME_HARTA = 1024;

/** Canalele sunt date, nu culori: R apă, G produs și piatră, B stropi. */
function canal(r: number, g: number, b: number): MeshBasicMaterial {
  const culoare = new Color().fromArray([r, g, b]);
  return new MeshBasicMaterial({ color: culoare, side: DoubleSide, toneMapped: false });
}

export async function masti(scene: Scene, camera: PerspectiveCamera, straturi: Straturi, latime: number, inaltime: number) {
  const renderer = new WebGPURenderer({ antialias: true });
  await renderer.init();
  renderer.setPixelRatio(1);
  renderer.setSize(latime, inaltime, false);
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = LinearSRGBColorSpace;

  const negru = canal(0, 0, 0);
  const apa = canal(1, 0, 0);
  const produs = canal(0, 1, 0);
  const strop = canal(0, 0, 1);

  const alStropilor = new Set<Object3D>(straturi.stropi.flat());
  const alProdusului = new Set<Object3D>();
  for (const radacina of straturi.produs) radacina.traverse((o) => alProdusului.add(o));
  // picăturile de pe piatră fac parte din ea
  scene.traverse((o) => {
    const mesh = o as Mesh;
    if (mesh.isMesh && mesh !== straturi.apa && !alStropilor.has(mesh) && o.position.lengthSq() === 0) {
      mesh.geometry.computeBoundingBox();
      const cutie = mesh.geometry.boundingBox!;
      // picăturile de pe lespede: mici, deasupra apei, aproape de centru
      if (cutie.min.y > 0 && cutie.max.x - cutie.min.x < 6) alProdusului.add(o);
    }
  });

  scene.background = new Color().fromArray([0, 0, 0]);
  scene.environment = null;

  const panzaCanvas = new OffscreenCanvas(latime, inaltime);
  const g = panzaCanvas.getContext("2d", { willReadFrequently: true })!;
  const trecere = (material: (mesh: Mesh) => MeshBasicMaterial | null) => {
    scene.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh) return;
      const m = material(mesh);
      mesh.visible = m !== null;
      if (m) mesh.material = m;
    });
    renderer.render(scene, camera);
    g.drawImage(renderer.domElement, 0, 0);
    return g.getImageData(0, 0, latime, inaltime);
  };

  // fără stropi: ce e apă și ce e produs
  const fara = trecere((mesh) => (alStropilor.has(mesh) ? null : mesh === straturi.apa ? apa : alProdusului.has(mesh) ? produs : negru));
  // cu stropii, ascunși de tot ce e în fața lor
  const cu = trecere((mesh) => (alStropilor.has(mesh) ? (mesh.geometry.getAttribute("position").count > 3 ? strop : null) : negru));
  renderer.dispose();

  // zona stropilor, lărgită cu câțiva pixeli: acolo scena animată pune fondul fără ei
  const raza = Math.max(3, Math.round(latime / 450));
  const umflat = new Uint8Array(latime * inaltime);
  const rand = new Uint8Array(latime * inaltime);
  for (let y = 0; y < inaltime; y++) {
    for (let x = 0; x < latime; x++) {
      if (cu.data[(y * latime + x) * 4 + 2] <= 8) continue;
      for (let d = Math.max(0, x - raza); d <= Math.min(latime - 1, x + raza); d++) rand[y * latime + d] = 255;
    }
  }
  for (let y = 0; y < inaltime; y++) {
    for (let x = 0; x < latime; x++) {
      if (!rand[y * latime + x]) continue;
      for (let d = Math.max(0, y - raza); d <= Math.min(inaltime - 1, y + raza); d++) umflat[d * latime + x] = 255;
    }
  }

  const masca = new ImageData(latime, inaltime);
  for (let i = 0; i < masca.data.length; i += 4) {
    masca.data[i] = fara.data[i];
    masca.data[i + 1] = fara.data[i + 1];
    masca.data[i + 2] = umflat[i / 4];
    masca.data[i + 3] = 255;
  }
  g.putImageData(masca, 0, 0);
  const blob = await panzaCanvas.convertToBlob({ type: "image/png" });

  return { blob, lumina: await hartaLuminii(straturi.lumina), date: { baza: Math.round(straturi.baza * 1000) / 1000 } };
}

/**
 * Cu cât luminează causticele fiecare loc de pe fund, față de fundul fără ele:
 * aceeași formulă ca la fund (natura.ts). Gri 0-255 înseamnă 0,75-1,5.
 */
async function hartaLuminii({ date, marime, latura }: Straturi["lumina"]): Promise<Blob> {
  const panza = new OffscreenCanvas(MARIME_HARTA, MARIME_HARTA);
  const g = panza.getContext("2d")!;
  const imagine = g.createImageData(MARIME_HARTA, MARIME_HARTA);
  const [x0, z0, l] = HARTA_LUMINII;
  for (let j = 0; j < MARIME_HARTA; j++) {
    const z = z0 + ((j + 0.5) / MARIME_HARTA) * l;
    for (let i = 0; i < MARIME_HARTA; i++) {
      const x = x0 + ((i + 0.5) / MARIME_HARTA) * l;
      const u = (x / latura + 0.5) * (marime - 1);
      const v = (z / latura + 0.5) * (marime - 1);
      let c = 1;
      if (u >= 0 && v >= 0 && u < marime - 1 && v < marime - 1) {
        const iu = Math.floor(u);
        const iv = Math.floor(v);
        const fu = u - iu;
        const fv = v - iv;
        const k = iv * marime + iu;
        c = date[k] * (1 - fu) * (1 - fv) + date[k + 1] * fu * (1 - fv) + date[k + marime] * (1 - fu) * fv + date[k + marime + 1] * fu * fv;
      }
      // stingerea cu depărtarea o face shaderul, după locul privit
      const valoare = (0.84 + 0.19 * Math.min(2.8, Math.pow(c, 1.4))) / 1.03;
      const k = (j * MARIME_HARTA + i) * 4;
      imagine.data.fill(Math.round(((valoare - 0.75) / 0.75) * 255), k, k + 3);
      imagine.data[k + 3] = 255;
    }
  }
  g.putImageData(imagine, 0, 0);
  return panza.convertToBlob({ type: "image/png" });
}
