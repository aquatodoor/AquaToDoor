/**
 * Scena vie a izvorului: fotografia randată, în care apa se mișcă. Undele,
 * lumina de pe fund și cercurile de la cursor sunt calculate aici; stropii sunt
 * filme randate cu același trasor; piatra, bidonul și cerul rămân pixelii
 * fotografiei, deci nimic nu se schimbă când scena pornește.
 */
import { useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei/core/PerformanceMonitor";
import { useFBO } from "@react-three/drei/core/Fbo";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  CustomBlending,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearSRGBColorSpace,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  BufferAttribute,
  Scene,
  ShaderMaterial,
  Matrix4,
  Texture,
  Vector2,
  Vector3,
  Vector4,
  NoBlending,
  type IUniform,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { asazaCamera } from "@/lib/3d/camera-erou";
import { HARTA_LUMINII } from "@/lib/3d/secventa";
import { culoriHex } from "@/lib/culoare";
import scena from "@/resurse/randari/erou-scena.json";
import { SOSIRE, type Cerere, type FilmStrop, type Redare } from "./filme";
import {
  FRAGMENT_APA,
  FRAGMENT_CONDENS,
  FRAGMENT_SIMULARE,
  VARF_CONDENS,
  VARF_PANZA,
} from "./shadere";

export type Cadru = "lat" | "panoramic" | "inalt";

/** Fereastra de apă în care se calculează cercurile: x, z, lățime, adâncime (dm). */
const DOMENIU = [-8, -6, 16, 14] as const;
const GRILA = [256, 224] as const;
const PAS_SIMULARE = 1 / 30;

export type { Cerere };

type DateAnsamblu = {
  cadru: Cadru;
  foto: Texture;
  faraStropi: Texture;
  masti: Texture;
  caustice: Texture;
  /** Stropii din stânga și din dreapta, cu textura filmului fiecăruia. */
  stropi: (FilmStrop & { textura: Texture })[];
  redare: Redare;
  /** Unde stă fotografia în pânză: x, y, lățime, înălțime, ca fracțiuni. */
  asezare: Vector4;
  /** Atingerile și cursorul, în ordinea venirii. */
  cereri: Cerere[];
};

export type ProprietatiIzvor = DateAnsamblu & {
  /** Camera fotografiei, ca gazda să poată afla unde e cursorul pe apă. */
  laCamera: (camera: PerspectiveCamera) => void;
  laPrimulCadru: () => void;
  /** Cât de repede merge: gazda scade rezoluția sau renunță la scenă. */
  laCalitate: (treapta: "urca" | "coboara", cadrePeSecunda: number) => void;
};

/** O culoare din temă ca numere sRGB: shaderele lucrează direct pe pixelii fotografiei. */
const uniformaCuloare = (hex: string) => ({ value: new Color().setStyle(hex, LinearSRGBColorSpace) });

const material = (vertexShader: string, fragmentShader: string, uniforms: Record<string, IUniform>) =>
  new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    // în coordonatele fotografiei (y în jos) fețele ajung întoarse
    side: DoubleSide,
    // culorile ies deja înmulțite cu opacitatea
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
  });

function plasa(geometrie: PlaneGeometry | InstancedBufferGeometry, m: ShaderMaterial, ordine: number) {
  const mesh = new Mesh(geometrie, m);
  mesh.frustumCulled = false;
  mesh.renderOrder = ordine;
  return mesh;
}

/** Raza bidonului și picăturile care alunecă pe el: unghi, de unde până unde, ritm. */
const RAZA_BIDON = 1.035;
const PRELINGERI = [
  { unghi: -0.55, sus: 3.02, jos: 2.3, pas: 0.13, ritm: 0.42, start: 0.1 },
  { unghi: 0.62, sus: 1.13, jos: 0.34, pas: 0.16, ritm: 0.33, start: 0.55 },
  { unghi: -0.2, sus: 1.1, jos: 0.4, pas: 0.11, ritm: 0.27, start: 0.8 },
];

/** Picături de condens care alunecă în salturi, cum fac pe un recipient rece. */
function creeazaPrelingeri(baza: number, proiectie: Matrix4, camera: PerspectiveCamera, marime: Vector2) {
  const loc = new Float32Array(PRELINGERI.length * 4);
  const urma = new Float32Array(PRELINGERI.length);
  const focala = marime.y / 2 / Math.tan((camera.fov * Math.PI) / 360);

  const geometrie = new InstancedBufferGeometry();
  const colturi = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
  geometrie.setAttribute("position", new BufferAttribute(colturi, 3));
  geometrie.setAttribute("colt", new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  geometrie.setIndex([0, 1, 2, 0, 2, 3]);
  const atributLoc = new InstancedBufferAttribute(loc, 4).setUsage(DynamicDrawUsage);
  const atributUrma = new InstancedBufferAttribute(urma, 1).setUsage(DynamicDrawUsage);
  geometrie.setAttribute("aLoc", atributLoc);
  geometrie.setAttribute("aUrma", atributUrma);
  geometrie.instanceCount = PRELINGERI.length;

  const p = new Vector3();
  const misca = (timp: number) => {
    PRELINGERI.forEach((d, i) => {
      const salturi = Math.ceil((d.sus - d.jos) / d.pas);
      // o pauză între două drumuri, ca picătura să nu reapară imediat
      const t = (timp * d.ritm + d.start * (salturi + 3)) % (salturi + 3);
      const n = Math.floor(t);
      const f = Math.min(1, Math.max(0, (t - n - 0.55) / 0.45));
      const parcurs = Math.min(salturi, n + f * f * (3 - 2 * f));
      const y = baza + d.sus - parcurs * d.pas;
      const unghi = d.unghi + 0.035 * Math.sin(y * 9 + i);
      p.set(Math.sin(unghi) * RAZA_BIDON, y, Math.cos(unghi) * RAZA_BIDON);
      const departare = camera.position.distanceTo(p);
      p.applyMatrix4(proiectie);
      // la pornire cresc din nimic, ca primul cadru să fie fotografia
      const apare = Math.min(1, t / 0.8) * Math.min(1, Math.max(0, salturi + 1.5 - t)) * Math.min(1, timp / 1.5);
      const raza = (0.028 * focala) / departare;
      loc.set([p.x / 2 + 0.5, 0.5 - p.y / 2, raza, apare], i * 4);
      urma[i] = Math.min(9, (parcurs * d.pas) / 0.028);
    });
    atributLoc.needsUpdate = true;
    atributUrma.needsUpdate = true;
  };
  return { geometrie, misca };
}

/**
 * Tot ce se desenează și cum avansează în timp. Stă în afara componentei:
 * uniformele se schimbă la fiecare cadru, fără ca React să afle.
 */
function creeazaAnsamblu({ cadru, foto, faraStropi, masti, caustice, stropi, redare, asezare, cereri }: DateAnsamblu) {
  const { baza } = scena.cadre[cadru === "inalt" ? "inalt" : "lat"];
  const imagine = foto.image as HTMLImageElement;
  const marime = new Vector2(imagine.naturalWidth, imagine.naturalHeight);

  const camera = new PerspectiveCamera();
  asazaCamera(camera, cadru === "lat" ? 2 : cadru === "panoramic" ? 4 : 0.8, baza);
  const proiectie = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

  const culori = culoriHex();
  const stare = { value: null as Texture | null };
  const domeniu = { value: new Vector4(...DOMENIU) };
  const celula = { value: new Vector2(1 / GRILA[0], 1 / GRILA[1]) };
  const [stanga, dreapta] = stropi;
  /** Cât din înălțimea filmului e culoare: restul e opacitatea, plus un spațiu. */
  const parte = ({ video }: FilmStrop) => (video.videoHeight - 16) / 2 / video.videoHeight;

  const apaU = {
    uSim: stare,
    uDomeniu: domeniu,
    uCelula: celula,
    uProiectie: { value: proiectie },
    uInversa: { value: proiectie.clone().invert() },
    uCamera: { value: camera.position.clone() },
    uTimp: { value: 0 },
    uAmp: { value: 0 },
    uDetaliu: { value: 1 },
    uCadru: { value: asezare },
    uFoto: { value: foto },
    uFaraStropi: { value: faraStropi },
    uMasti: { value: masti },
    uCaustice: { value: caustice },
    // creasta care vine înaintea fiecărui strop: x, z, momentul în care ajunge, tărie
    // tărie 0 până la prima pauză (un Vector4 gol are w = 1)
    uSosire: { value: [new Vector4(0, 0, 0, 0), new Vector4(0, 0, 0, 0)] },
    uHarta: { value: new Vector3(...HARTA_LUMINII) },
    uFilm0: { value: stanga.textura },
    uFilm1: { value: dreapta.textura },
    uLoc0: { value: new Vector4(...(stanga.loc as [number, number, number, number])) },
    uLoc1: { value: new Vector4(...(dreapta.loc as [number, number, number, number])) },
    uParte: { value: new Vector2(parte(stanga), parte(dreapta)) },
    // cerul oglindit și adâncul: ce se vede când un val își schimbă fața
    uCer: uniformaCuloare(culori.spuma),
    uAdanc: uniformaCuloare(culori.adanc),
  };
  const apa = material(VARF_PANZA, FRAGMENT_APA, apaU);

  const prelingeri = creeazaPrelingeri(baza, proiectie, camera, marime);
  const condens = material(VARF_CONDENS, FRAGMENT_CONDENS, {
    uCadru: apaU.uCadru,
    uFoto: apaU.uFoto,
    uFotoMarime: { value: marime },
    uCer: uniformaCuloare(culori.spuma),
    uAdanc: uniformaCuloare(culori.adanc),
  });

  const pas = material(VARF_PANZA, FRAGMENT_SIMULARE, {
    uStare: { value: null },
    uDomeniu: domeniu,
    uCelula: celula,
    uCad: { value: Array.from({ length: 8 }, () => new Vector4()) },
  });
  // fără amestec: scrie starea așa cum e
  pas.blending = NoBlending;
  const patrat = new PlaneGeometry(2, 2);
  const lume = new Scene().add(plasa(patrat, pas, 0));
  const ortografica = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const ceas = { trecut: 0, timp: 0, datorie: 0, care: 0, picatura: 1.5, rar: 1, caderi: [] as Cerere[] };

  function avanseaza(gl: WebGLRenderer, delta: number, tinte: WebGLRenderTarget[]) {
    const dt = Math.min(delta, 0.05);
    ceas.trecut += dt;
    // mișcarea pornește de la zero și crește lin: primul cadru este chiar fotografia
    const x = Math.min(1, ceas.trecut / 2.6);
    const rampa = x * x * (3 - 2 * x);
    ceas.timp += dt * rampa;
    apaU.uTimp.value = ceas.timp;
    apaU.uAmp.value = rampa;
    // pauzele dintre stropi sunt în timp real, ca filmele, și când cadrele vin rar
    redare.avanseaza(delta, ceas.caderi, (parte) => {
      const [x, z] = stropi[parte].centru;
      apaU.uSosire.value[parte].set(x, z, ceas.timp + SOSIRE, 1);
    });
    prelingeri.misca(ceas.timp);

    // din când în când, câte o picătură mică în apa liniștită
    ceas.picatura -= dt * rampa;
    if (ceas.picatura <= 0) {
      ceas.picatura = (0.35 + Math.random() * 1.4) * ceas.rar;
      ceas.caderi.push({ x: -6 + Math.random() * 11, z: -1 + Math.random() * 7.5, raza: 0.13, tarie: 0.012 + Math.random() * 0.016 });
    }

    ceas.datorie = Math.min(ceas.datorie + dt, PAS_SIMULARE * 2);
    while (ceas.datorie >= PAS_SIMULARE) {
      ceas.datorie -= PAS_SIMULARE;
      for (const loc of pas.uniforms.uCad.value as Vector4[]) {
        const cerere = cereri.shift() ?? ceas.caderi.shift();
        if (cerere) loc.set(cerere.x, cerere.z, cerere.raza, cerere.tarie);
        else loc.set(0, 0, 0, 0);
      }
      pas.uniforms.uStare.value = tinte[ceas.care].texture;
      ceas.care = 1 - ceas.care;
      gl.setRenderTarget(tinte[ceas.care]);
      gl.render(lume, ortografica);
      gl.setRenderTarget(null);
    }
    stare.value = tinte[ceas.care].texture;
  }

  /** Pe un dispozitiv care gâfâie: refracție mai simplă și mai puține picături. */
  function treapta(redusa: boolean) {
    apaU.uDetaliu.value = redusa ? 0 : 1;
    prelingeri.geometrie.instanceCount = redusa ? 1 : PRELINGERI.length;
    ceas.rar = redusa ? 2.5 : 1;
  }

  return {
    camera,
    avanseaza,
    treapta,
    obiecte: [plasa(patrat, apa, 0), plasa(prelingeri.geometrie, condens, 1)],
    elibereaza() {
      for (const m of [apa, condens, pas]) m.dispose();
      prelingeri.geometrie.dispose();
      patrat.dispose();
    },
  };
}

export function Izvor({ laCamera, laPrimulCadru, laCalitate, cadru, foto, faraStropi, masti, caustice, stropi, redare, asezare, cereri }: ProprietatiIzvor) {
  const prima = useFBO(GRILA[0], GRILA[1], { depthBuffer: false });
  const aDoua = useFBO(GRILA[0], GRILA[1], { depthBuffer: false });
  const ansamblu = useMemo(
    () => creeazaAnsamblu({ cadru, foto, faraStropi, masti, caustice, stropi, redare, asezare, cereri }),
    [cadru, foto, faraStropi, masti, caustice, stropi, redare, asezare, cereri],
  );

  useEffect(() => {
    laCamera(ansamblu.camera);
    return () => ansamblu.elibereaza();
  }, [ansamblu, laCamera]);

  const cadre = useRef(0);
  useFrame(({ gl }, delta) => {
    ansamblu.avanseaza(gl, delta, [prima, aDoua]);
    // al doilea cadru: primul e sigur desenat și se poate arăta pânza
    if (++cadre.current === 2) laPrimulCadru();
  });

  return (
    <PerformanceMonitor
      ms={300}
      iterations={8}
      // praguri fixe: cele relative la cel mai bun rezultat ar trece drept bun un dispozitiv mereu lent
      bounds={() => [45, 58]}
      onDecline={(api) => {
        ansamblu.treapta(true);
        laCalitate("coboara", api.fps);
      }}
      onIncline={(api) => {
        ansamblu.treapta(false);
        laCalitate("urca", api.fps);
      }}
    >
      {ansamblu.obiecte.map((obiect) => (
        <primitive key={obiect.uuid} object={obiect} />
      ))}
    </PerformanceMonitor>
  );
}
