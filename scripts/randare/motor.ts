/**
 * Rulează în browser: construiește scena cerută, o randează prin path tracing
 * (WebGPU), o curăță de zgomot (Open Image Denoise) și trimite imaginea.
 */
import { Mesh, NeutralToneMapping, Vector3, type PerspectiveCamera, type Scene } from "three";
import { WebGPURenderer } from "three/webgpu";
import { OIDNDenoiser, WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { initUNetFromURL } from "oidn-webgpu";
import { masti, type Straturi } from "./masti";
import { construieste } from "./scene/index";

declare global {
  interface Window {
    randeaza: (cerere: Cerere) => Promise<{ mesaj: string; date?: object }>;
    pregatesteSecventa: (cerere: CerereSecventa) => Promise<{ baza: number; zone: number[][]; caderi: Straturi["caderi"]; centre: number[][] }>;
    cadruSecventa: (k: number) => Promise<void>;
    gataDeRandare: boolean;
  }
}

export type Cerere = {
  scena: string;
  latime: number;
  inaltime: number;
  esantioane: number;
  nume: string;
  /** Straturile scenei animate: apa fără stropi și fără caustice, respectiv măștile. */
  strat?: "placa" | "masti";
};

export type CerereSecventa = Omit<Cerere, "strat"> & { cadre: number; pas: number };

async function fonturi() {
  const lista = [
    new FontFace("Literata", "url(/resurse/fonturi/literata-400.ttf)"),
    new FontFace("Manrope", "url(/resurse/fonturi/manrope-500.ttf)"),
  ];
  for (const font of lista) document.fonts.add(await font.load());
}

const trimite = (nume: string, blob: Blob) => fetch(`/salveaza?nume=${nume}`, { method: "POST", body: blob });

/** Un trasor de raze pe o pânză de mărimea dată, cu reglajele tuturor imaginilor site-ului. */
async function trasorNou(latime: number, inaltime: number, esantioane: number) {
  // tipurile WebGPU nu sunt în proiect: aici ajung numai cele două lucruri folosite
  const { gpu } = navigator as unknown as { gpu: { requestAdapter(o: object): Promise<{ limits: Record<string, number> } | null> } };
  const adaptor = await gpu.requestAdapter({ powerPreference: "high-performance" });
  if (!adaptor) throw new Error("Nu există adaptor WebGPU.");
  const renderer = new WebGPURenderer({
    antialias: false,
    requiredLimits: {
      maxStorageBufferBindingSize: adaptor.limits.maxStorageBufferBindingSize,
      maxBufferSize: adaptor.limits.maxBufferSize,
      maxStorageBuffersPerShaderStage: adaptor.limits.maxStorageBuffersPerShaderStage,
    },
  });
  await renderer.init();
  renderer.setPixelRatio(1);
  renderer.setSize(latime, inaltime, false);
  renderer.toneMapping = NeutralToneMapping;
  document.body.replaceChildren(renderer.domElement);

  const trasor = new WebGPUPathTracer(renderer);
  trasor.renderDelay = 0;
  trasor.minSamples = 0;
  trasor.fadeDuration = 0;
  trasor.dynamicLowRes = false;
  trasor.maxBounces = 16;
  trasor.maxTransparentBounces = 24;
  trasor.filterGlossyFactor = 0.3;
  trasor.clampIndirect = 12;
  trasor.maxSamples = esantioane;
  trasor.setDenoiser(new OIDNDenoiser({ initUNetFromURL, auxWeightsUrl: "/cache/oidn/rt_hdr_alb_nrm.tza" }));

  const coada = (renderer.backend as unknown as { device: { queue: { onSubmittedWorkDone(): Promise<void> } } }).device.queue;
  /** Adună toate eșantioanele și salvează imaginea sub numele dat. */
  const randeazaSi = async (nume: string) => {
    trasor.frameBudget = 6_000_000;
    while (!trasor.complete) {
      trasor.renderSample();
      await coada.onSubmittedWorkDone();
      await new Promise((gata) => setTimeout(gata, 0));
    }
    // imaginea se citește în același pas în care e desenată, altfel pânza WebGPU se golește
    trasor.renderTo(null);
    const blob = await new Promise<Blob | null>((gata) => renderer.domElement.toBlob(gata, "image/png"));
    await trimite(nume, blob!);
  };
  return { renderer, trasor, randeazaSi };
}

window.randeaza = async ({ scena, latime, inaltime, esantioane, nume, strat }) => {
  const start = performance.now();
  const timp = () => `${((performance.now() - start) / 1000).toFixed(0)} s`;
  if (strat === "masti") {
    const { scene, camera, straturi } = await construieste(scena, latime / inaltime);
    const { blob, lumina, date } = await masti(scene, camera, straturi!, latime, inaltime);
    await trimite(`${nume}-masti`, blob);
    await trimite("erou-caustice", lumina);
    return { mesaj: `${nume}: măști, ${timp()}`, date };
  }
  const { renderer, trasor, randeazaSi } = await trasorNou(latime, inaltime, esantioane);
  const { scene, camera, expunere = 1, straturi } = await construieste(scena, latime / inaltime, { plat: strat === "placa" });
  renderer.toneMappingExposure = expunere;
  if (strat === "placa") scene.remove(...straturi!.stropi.flat());
  await trasor.setScene(scene, camera);
  const salvat = strat ? `${nume}-${strat}` : nume;
  await randeazaSi(salvat);
  trasor.dispose();
  renderer.dispose();
  return { mesaj: `${salvat}: ${latime}x${inaltime}, ${esantioane} eșantioane, ${timp()}` };
};

/**
 * Secvența stropilor: pentru fiecare grup, numai dreptunghiul în care se mișcă
 * apa lui, cadru cu cadru, plus același dreptunghi fără stropi (`curat`), din
 * care se află apoi ce pixeli sunt ai stropilor.
 */
function secventa() {
  let stare: {
    cerere: CerereSecventa;
    scene: Scene;
    camera: PerspectiveCamera;
    straturi: Straturi;
    /** x, y, lățime, înălțime în pixeli, pe grup. */
    zone: number[][];
    unelte: Awaited<ReturnType<typeof trasorNou>>;
    vedere: { fullWidth: number; fullHeight: number; offsetX: number; offsetY: number; width: number; height: number };
  };

  /** Camera privește numai dreptunghiul unui grup, la aceeași scară cu cadrul întreg. */
  async function randeazaZona(grup: number, nume: string) {
    const { cerere, camera, zone, unelte, vedere } = stare;
    const [x, y, w, h] = zone[grup];
    camera.setViewOffset(
      vedere.fullWidth,
      vedere.fullHeight,
      vedere.offsetX + (x / cerere.latime) * vedere.width,
      vedere.offsetY + (y / cerere.inaltime) * vedere.height,
      (w / cerere.latime) * vedere.width,
      (h / cerere.inaltime) * vedere.height,
    );
    // altfel filmul nu s-ar suprapune peste imaginea statică
    if (Math.abs(camera.aspect / (cerere.latime / cerere.inaltime) - 1) > 0.001) throw new Error(`Raport greșit: ${camera.aspect}`);
    unelte.renderer.setSize(w, h, false);
    unelte.trasor.updateCamera();
    unelte.trasor.reset();
    await unelte.randeazaSi(nume);
  }

  window.pregatesteSecventa = async (cerere) => {
    const { latime, inaltime, cadre, pas } = cerere;
    const unelte = await trasorNou(latime, inaltime, cerere.esantioane);
    const construita = await construieste(cerere.scena, latime / inaltime);
    const { scene, camera, expunere = 1 } = construita;
    const straturi = construita.straturi!;
    unelte.renderer.toneMappingExposure = expunere;
    const v = camera.view;
    const vedere = v?.enabled
      ? { fullWidth: v.fullWidth, fullHeight: v.fullHeight, offsetX: v.offsetX, offsetY: v.offsetY, width: v.width, height: v.height }
      : // setViewOffset ia raportul camerei din primele două valori, deci aici stau mărimile reale
        { fullWidth: latime, fullHeight: inaltime, offsetX: 0, offsetY: 0, width: latime, height: inaltime };

    // dreptunghiul fiecărui grup: tot ce ating stropii lui, în tot timpul secvenței
    const zone = straturi.stropi.map(() => [latime, inaltime, 0, 0]);
    const p = new Vector3();
    for (let k = 0; k < cadre; k++) {
      // pentru dreptunghiuri ajunge o formă grosieră
      straturi.stropiLa(k * pas, 0.05);
      straturi.stropi.forEach((plase, grup) => {
        const z = zone[grup];
        for (const mesh of plase as readonly Mesh[]) {
          if (!mesh.visible) continue;
          const pozitii = mesh.geometry.getAttribute("position");
          for (let i = 0; i < pozitii.count; i += 3) {
            p.fromBufferAttribute(pozitii, i).project(camera);
            const x = (p.x * 0.5 + 0.5) * latime;
            const y = (0.5 - p.y * 0.5) * inaltime;
            z[0] = Math.min(z[0], x);
            z[1] = Math.min(z[1], y);
            z[2] = Math.max(z[2], x);
            z[3] = Math.max(z[3], y);
          }
        }
      });
    }
    const margine = Math.round(latime * 0.01);
    const incadrate = zone.map(([x0, y0, x1, y1]) => {
      const x = Math.max(0, Math.floor(x0 - margine));
      const y = Math.max(0, Math.floor(y0 - margine));
      const w = Math.ceil((Math.min(latime, x1 + margine) - x) / 16) * 16;
      const h = Math.ceil((Math.min(inaltime, y1 + margine) - y) / 16) * 16;
      return [Math.min(x, latime - w), Math.min(y, inaltime - h), w, h];
    });
    stare = { cerere, scene, camera, straturi, zone: incadrate, unelte, vedere };

    // aceleași dreptunghiuri fără stropi
    const plase = straturi.stropi.flat();
    scene.remove(...plase);
    await unelte.trasor.setScene(scene, camera);
    for (let grup = 0; grup < incadrate.length; grup++) await randeazaZona(grup, `sec-${cerere.nume}-${grup}-curat`);
    scene.add(...plase);

    return { baza: straturi.baza, zone: incadrate.map(([x, y, w, h]) => [x, y, w, h]), caderi: straturi.caderi, centre: straturi.centre };
  };

  window.cadruSecventa = async (k) => {
    const { cerere, scene, camera, straturi, zone, unelte, vedere } = stare;
    straturi.stropiLa(k * cerere.pas);
    camera.setViewOffset(vedere.fullWidth, vedere.fullHeight, vedere.offsetX, vedere.offsetY, vedere.width, vedere.height);
    // numai plasele vizibile intră în scenă
    const plase = straturi.stropi.flat();
    scene.remove(...plase);
    const vizibile = plase.filter((m) => m.visible);
    if (vizibile.length) scene.add(...vizibile);
    await unelte.trasor.setScene(scene, camera);
    for (let grup = 0; grup < zone.length; grup++) await randeazaZona(grup, `sec-${cerere.nume}-${grup}-${k}`);
  };
}
secventa();

await fonturi();
window.gataDeRandare = true;
