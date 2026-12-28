/**
 * Lumina de dimineață: cer fotografiat (HDRI, CC0) deschis spre albastru pal,
 * soare lateral din spate și panouri de studio pentru reflexiile din plastic.
 */
import { DataTexture, EquirectangularReflectionMapping, FloatType, LinearFilter, RGBAFormat, Vector3, type Color } from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { culoare } from "../../../lib/3d/materiale";

const grade = Math.PI / 180;

/** Azimut 0 = în fața camerei (spre -z), pozitiv spre dreapta. */
export function directie(azimut: number, inaltime: number): Vector3 {
  const a = azimut * grade;
  const e = inaltime * grade;
  return new Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
}

export type Panou = {
  azimut: number;
  inaltime: number;
  latime: number;
  tarie: number;
  /** Jumătatea înălțimii panoului, în grade. */
  adancime: number;
  moale?: number;
  culoare?: Color;
};

export type SetariCer = {
  soare: {
    azimut: number;
    inaltime: number;
    tarie: number;
    raza?: number;
    /** Cât de cald e discul: cât rămâne din verde și albastru. */
    nuanta?: [number, number];
  };
  panouri?: Panou[];
  /** Cât din fotografie rămâne în gradient (0..1). */
  foto?: number;
  /** Luminozitatea orizontului și a zenitului. */
  orizont?: number;
  zenit?: number;
  /** Culorile cerului, de jos în sus; implicit cele ale dimineții de afară. */
  culori?: [Color, Color, Color];
};

let brut: Promise<{ data: Float32Array; width: number; height: number }> | null = null;

function incarcaHdr() {
  brut ??= new HDRLoader()
    .setDataType(FloatType)
    .loadAsync("/cache/cer.hdr")
    .then((t) => t.image as { data: Float32Array; width: number; height: number });
  return brut;
}

const treapta = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export async function cer({ soare, panouri = [], foto = 0.25, orizont = 1.05, zenit = 0.55, culori }: SetariCer): Promise<DataTexture> {
  const sursa = await incarcaHdr();
  const latime = 2048;
  const inaltime = 1024;
  const data = new Float32Array(latime * inaltime * 4);

  const [laOrizont, mijloc, sus] = culori ?? [culoare("spuma", 0.2), culoare("apa-lumina", 0.08), culoare("primary", 0.3)];
  const jos = culoare("spuma").multiplyScalar(0.55);
  const cald = culoare("accent", 0.55);

  const dirSoare = directie(soare.azimut, soare.inaltime);
  const razaSoare = (soare.raza ?? 2.2) * grade;
  const [verde, albastru] = soare.nuanta ?? [0.9, 0.76];

  const panou = panouri.map((p) => {
    const centru = directie(p.azimut, p.inaltime);
    const dreapta = new Vector3().crossVectors(centru, new Vector3(0, 1, 0)).normalize();
    const susPanou = new Vector3().crossVectors(dreapta, centru).normalize();
    return { ...p, centru, dreapta, susPanou };
  });

  const d = new Vector3();
  for (let rand = 0; rand < inaltime; rand++) {
    // rândul 0 este sus, ca în fișierele HDR
    const elevatie = (0.5 - (rand + 0.5) / inaltime) * Math.PI;
    for (let col = 0; col < latime; col++) {
      const unghi = ((col + 0.5) / latime - 0.5) * Math.PI * 2;
      d.set(Math.cos(unghi) * Math.cos(elevatie), Math.sin(elevatie), Math.sin(unghi) * Math.cos(elevatie));
      const e = elevatie / grade;

      const c = laOrizont.clone().lerp(mijloc, treapta(0.2, 7, e)).lerp(sus, treapta(6, 55, e));
      let tarie = orizont + (zenit - orizont) * treapta(2, 45, e);
      if (e < 0) {
        c.copy(laOrizont).lerp(jos, treapta(0, 25, -e));
        tarie = orizont * (1 - 0.5 * treapta(0, 30, -e));
      }
      let r = c.r * tarie;
      let g = c.g * tarie;
      let b = c.b * tarie;

      // nori și neregularități din fotografie, ca luminanță
      if (foto > 0 && e > -2) {
        const sx = Math.floor(((col / latime + 0.5) % 1) * sursa.width);
        const sy = Math.min(sursa.height - 1, Math.floor((rand / inaltime) * sursa.height));
        const i = (sy * sursa.width + sx) * 4;
        const l = Math.min(1.6, 0.21 * sursa.data[i] + 0.72 * sursa.data[i + 1] + 0.07 * sursa.data[i + 2]);
        const f = 1 + foto * (l - 0.55);
        r *= f;
        g *= f;
        b *= f;
      }

      // halou cald în jurul soarelui, apoi discul
      const unghiSoare = d.angleTo(dirSoare);
      const halou = Math.exp(-((unghiSoare / (34 * grade)) ** 2)) * 1.1;
      r += cald.r * halou;
      g += cald.g * halou;
      b += cald.b * halou;
      const disc = 1 - treapta(razaSoare * 0.7, razaSoare * 1.3, unghiSoare);
      r += soare.tarie * disc;
      g += soare.tarie * verde * disc;
      b += soare.tarie * albastru * disc;

      for (const p of panou) {
        const inFata = d.dot(p.centru);
        if (inFata <= 0.2) continue;
        const x = Math.atan2(d.dot(p.dreapta), inFata) / grade;
        const y = Math.atan2(d.dot(p.susPanou), inFata) / grade;
        const moale = p.moale ?? 6;
        const m = (1 - treapta(p.latime - moale, p.latime + moale, Math.abs(x))) * (1 - treapta(p.adancime - moale, p.adancime + moale, Math.abs(y)));
        if (m <= 0) continue;
        const cp = p.culoare;
        r = r * (1 - m) + p.tarie * (cp?.r ?? 1) * m;
        g = g * (1 - m) + p.tarie * (cp?.g ?? 1) * m;
        b = b * (1 - m) + p.tarie * (cp?.b ?? 1) * m;
      }

      data.set([r, g, b, 1], (rand * latime + col) * 4);
    }
  }

  const textura = new DataTexture(data, latime, inaltime, RGBAFormat, FloatType);
  textura.mapping = EquirectangularReflectionMapping;
  textura.minFilter = LinearFilter;
  textura.magFilter = LinearFilter;
  textura.flipY = true;
  textura.needsUpdate = true;
  return textura;
}
