/**
 * Stropii de apă în timp: o coroană ca o pânză continuă care izbucnește din apă,
 * cu câteva limbi inegale, curbate fiecare altfel. Pânza e groasă la picior,
 * se subțiază spre margine, unde are un tiv îngroșat; numai vârfurile limbilor
 * se trag în fire scurte și se rup în picături. Când limba cade, pânza se
 * găurește și se desface în picături.
 *
 * Totul e determinist și se poate calcula la orice moment, deci fotografia
 * statică și cadrele scenei animate sunt momente ale aceleiași simulări.
 * Unitățile: decimetri și secunde de film. Gravitația e cea reală încetinită de
 * circa 3,6 ori, ca într-o filmare de produs.
 */
import { BufferAttribute, BufferGeometry, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from "three";
import { edgeTable, triTable } from "three/addons/objects/MarchingCubes.js";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { aleator, zgomot } from "./zgomot";

export const GRAVITATIE = 7.6;

export type Coroana = {
  x: number;
  z: number;
  /** Raza la bază, în decimetri. */
  raza: number;
  /** Cât urcă limba cea mai înaltă. */
  inaltime: number;
  /** Din care parte a secvenței face parte: fiecare parte se redă separat. */
  grup: number;
  /** Partea de cerc acoperită, în radiani: de unde și cât. */
  de?: number;
  arc?: number;
  /** Cât se deschide pânza spre exterior. */
  evazare?: number;
  /** Câte limbi se ridică din pânză. */
  limbi?: number;
  /** Cât urcă pânza dintre limbi. */
  fusta?: number;
  /** Spre unde urcă cel mai sus (radiani): stropii nu sunt simetrici. */
  vant?: number;
  stropi?: number;
};

/** O picătură din aer: unde e, încotro zboară și cât e de lungită. */
export type Picatura = {
  pozitie: Vector3;
  directie: Vector3;
  raza: number;
  lungire: number;
};

export type Parte = {
  /** Pânzele și firele lor: o singură suprafață de apă. */
  panze: BufferGeometry | null;
  /** Picăturile desprinse, fiecare separată. */
  picaturi: Picatura[];
};

/** Unde și când cade ceva înapoi în apă: scena animată lasă acolo un cerc. */
export type Cadere = { grup: number; t: number; x: number; z: number; tarie: number };

const neted = (a: number, b: number, k: number) => {
  const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (b - a)) / k));
  return b + (a - b) * h - k * h * (1 - h);
};

const lin = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Diferența dintre două unghiuri, în (-π, π]. */
const unghiIntre = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

class Camp {
  readonly nx: number;
  readonly ny: number;
  readonly nz: number;
  readonly valori: Float32Array;
  readonly minim: Vector3;
  readonly pas: number;

  constructor(minim: Vector3, maxim: Vector3, pas: number) {
    this.minim = minim;
    this.pas = pas;
    this.nx = Math.ceil((maxim.x - minim.x) / pas) + 1;
    this.ny = Math.ceil((maxim.y - minim.y) / pas) + 1;
    this.nz = Math.ceil((maxim.z - minim.z) / pas) + 1;
    this.valori = new Float32Array(this.nx * this.ny * this.nz).fill(1);
  }

  /** Unește în câmp o formă dată prin distanță, numai în cutia ei. */
  adauga(min: Vector3, max: Vector3, k: number, distanta: (x: number, y: number, z: number) => number) {
    const { pas, minim, nx, ny, nz, valori } = this;
    const margine = k + pas * 2;
    const ia = (v: number, o: number) => Math.max(0, Math.floor((v - margine - o) / pas));
    const pana = (v: number, o: number, n: number) => Math.min(n - 1, Math.ceil((v + margine - o) / pas));
    for (let kz = ia(min.z, minim.z); kz <= pana(max.z, minim.z, nz); kz++) {
      for (let j = ia(min.y, minim.y); j <= pana(max.y, minim.y, ny); j++) {
        for (let i = ia(min.x, minim.x); i <= pana(max.x, minim.x, nx); i++) {
          const d = distanta(minim.x + i * pas, minim.y + j * pas, minim.z + kz * pas);
          if (d > k + pas * 2) continue;
          const c = i + nx * (j + ny * kz);
          valori[c] = neted(valori[c], d, k);
        }
      }
    }
  }

  /**
   * Unește o pânză ridicată în jurul axei (cx, cz), coloană cu coloană: pentru o
   * distanță `d` de axă și un unghi `u`, `coloana` spune până unde urcă și cât
   * e de departe un punct aflat la înălțimea `y`.
   */
  panza(
    cx: number,
    cz: number,
    razaMin: number,
    razaMax: number,
    coloana: (d: number, u: number) => { sus: number; distanta: (y: number) => number } | null,
    k: number,
  ) {
    const { pas, minim, nx, ny, nz, valori } = this;
    for (let kz = 0; kz < nz; kz++) {
      const dz = minim.z + kz * pas - cz;
      for (let i = 0; i < nx; i++) {
        const dx = minim.x + i * pas - cx;
        const d = Math.hypot(dx, dz);
        if (d < razaMin || d > razaMax) continue;
        const col = coloana(d, Math.atan2(dz, dx));
        if (!col) continue;
        const pana = Math.min(ny - 1, Math.ceil((col.sus + 0.1 - minim.y) / pas));
        for (let j = 0; j <= pana; j++) {
          const dist = col.distanta(minim.y + j * pas);
          if (dist > k + pas * 2) continue;
          const c = i + nx * (j + ny * kz);
          valori[c] = neted(valori[c], dist, k);
        }
      }
    }
  }

  /**
   * Un fir din mai multe segmente. Fiecare segment atinge numai cutia lui;
   * unirea are racord mic, ca îmbinările să nu se umfle.
   */
  fir(puncte: Vector3[], raze: number[], k: number) {
    for (let i = 0; i < puncte.length - 1; i++) {
      const a = puncte[i];
      const b = puncte[i + 1];
      const ra = raze[i];
      const rb = raze[i + 1];
      const r = Math.max(ra, rb);
      const min = new Vector3(Math.min(a.x, b.x) - r, Math.min(a.y, b.y) - r, Math.min(a.z, b.z) - r);
      const max = new Vector3(Math.max(a.x, b.x) + r, Math.max(a.y, b.y) + r, Math.max(a.z, b.z) + r);
      const bax = b.x - a.x;
      const bay = b.y - a.y;
      const baz = b.z - a.z;
      const l2 = bax * bax + bay * bay + baz * baz || 1e-9;
      this.adauga(min, max, k, (x, y, z) => {
        const t = Math.min(1, Math.max(0, ((x - a.x) * bax + (y - a.y) * bay + (z - a.z) * baz) / l2));
        return Math.hypot(x - a.x - bax * t, y - a.y - bay * t, z - a.z - baz * t) - (ra + (rb - ra) * t);
      });
    }
  }

  geometrie(): BufferGeometry | null {
    const { nx, ny, nz, valori, pas, minim } = this;
    const colturi = [
      [0, 0, 0],
      [1, 0, 0],
      [1, 1, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ];
    const muchii = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
    const pozitii: number[] = [];
    const indici: number[] = [];
    const varfuri = new Map<number, number>();
    const e = new Array<number>(12);
    const salt = colturi.map(([i, j, k]) => i + nx * (j + ny * k));
    const v = new Float64Array(8);

    for (let k = 0; k < nz - 1; k++) {
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const baza = i + nx * (j + ny * k);
          let cub = 0;
          for (let c = 0; c < 8; c++) {
            v[c] = valori[baza + salt[c]];
            if (v[c] < 0) cub |= 1 << c;
          }
          const masca = edgeTable[cub];
          if (!masca) continue;
          for (let m = 0; m < 12; m++) {
            if (!(masca & (1 << m))) continue;
            const [a, b] = muchii[m];
            const pa = baza + salt[a];
            const pb = baza + salt[b];
            const axa = colturi[a][0] !== colturi[b][0] ? 0 : colturi[a][1] !== colturi[b][1] ? 1 : 2;
            const cheie = Math.min(pa, pb) * 3 + axa;
            let id = varfuri.get(cheie);
            if (id === undefined) {
              const t = v[a] / (v[a] - v[b]);
              id = pozitii.length / 3;
              pozitii.push(
                minim.x + (i + colturi[a][0] + (colturi[b][0] - colturi[a][0]) * t) * pas,
                minim.y + (j + colturi[a][1] + (colturi[b][1] - colturi[a][1]) * t) * pas,
                minim.z + (k + colturi[a][2] + (colturi[b][2] - colturi[a][2]) * t) * pas,
              );
              varfuri.set(cheie, id);
            }
            e[m] = id;
          }
          // orientarea corectă: normalele spre exteriorul apei
          for (let t = cub * 16; triTable[t] !== -1; t += 3) indici.push(e[triTable[t]], e[triTable[t + 2]], e[triTable[t + 1]]);
        }
      }
    }
    if (!indici.length) return null;
    const geometrie = new BufferGeometry();
    geometrie.setAttribute("position", new BufferAttribute(new Float32Array(pozitii), 3));
    geometrie.setIndex(indici);
    geometrie.computeVertexNormals();
    return geometrie;
  }
}

/** Picături alungite pe direcția de zbor. */
const sfera = (() => {
  let baza: BufferGeometry | null = null;
  return (p: Picatura) => {
    if (!baza) {
      const g = new IcosahedronGeometry(1, 3);
      g.deleteAttribute("uv");
      g.deleteAttribute("normal");
      baza = mergeVertices(g);
      baza.computeVertexNormals();
    }
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), p.directie.clone().normalize());
    return baza.clone().applyMatrix4(new Matrix4().compose(p.pozitie, q, new Vector3(p.raza, p.raza * p.lungire, p.raza)));
  };
})();

/** Geometria unor picături, una lângă alta, pentru o singură plasă. */
export function geometriePicaturi(lista: Picatura[]): BufferGeometry | null {
  if (!lista.length) return null;
  return mergeGeometries(lista.map((p) => sfera(p).toNonIndexed()));
}

/** Cât urcă la momentul `t` ceva aruncat ca să ajungă la înălțimea `H`. */
const zbor = (H: number, t: number) => (t <= 0 ? 0 : Math.max(0, Math.sqrt(2 * GRAVITATIE * H) * t - (GRAVITATIE / 2) * t * t));

type Limba = {
  /** Unghiul la care urcă, jumătatea de lățime la picior și înălțimea maximă. */
  u: number;
  lat: number;
  H: number;
  intarziere: number;
  /** Cât se apleacă în lateral (radiani) și cât se răsfrânge în afară spre vârf. */
  rasucire: number;
  rasfrangere: number;
  /** Momentul în care ajunge sus. */
  varf: number;
};

/** O picătură care zboară singură de la `t0`. */
type Strop = { t0: number; o: Vector3; v: Vector3; raza: number; lungire: number };

type Coroane = Coroana & { n: number; lim: Limba[]; picaturi: Strop[] };

/** Până aici trebuie să fi căzut totul: după aceea filmul arată apa liniștită. */
const ULTIMA = 1.86;

/** Când ajunge în apă o picătură. */
const cade = (s: Strop) => s.t0 + (s.v.y + Math.sqrt(Math.max(0, s.v.y * s.v.y + 2 * GRAVITATIE * s.o.y))) / GRAVITATIE;

const CASUTE = 1440;
const casuta = (u: number) => ((Math.floor((u / (Math.PI * 2)) * CASUTE) % CASUTE) + CASUTE) % CASUTE;

export function stropire(
  coroane: Coroana[],
  {
    samanta = 5,
    accepta = () => true,
    ocupat = () => false,
  }: {
    samanta?: number;
    /** Unde au voie picăturile: zona de text a paginii rămâne curată. */
    accepta?: (p: Vector3) => boolean;
    /** Loc prin care apa nu trece: traiectoriile care ajung acolo nu pornesc. */
    ocupat?: (p: Vector3) => boolean;
  } = {},
) {
  const rand = aleator(samanta);

  /** Drumul întreg al ceva aruncat de la `o` cu viteza `v` nu trece prin locuri interzise. */
  const liber = (o: Vector3, v: Vector3) => {
    const pana = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 2 * GRAVITATIE * o.y))) / GRAVITATIE;
    for (let i = 1; i <= 24; i++) {
      const t = (pana * i) / 24;
      const p = new Vector3(o.x + v.x * t, o.y + v.y * t - (GRAVITATIE / 2) * t * t, o.z + v.z * t);
      if (ocupat(p) || !accepta(p)) return false;
    }
    return true;
  };

  // unde se ridică limbile față de partea cea mai înaltă și cât de sus
  const ASEZARE = [0, 1.45, -1.2, 2.75, -2.45];
  const COTE = [1, 0.66, 0.54, 0.4, 0.34];

  const toate: Coroane[] = coroane.map((c, n) => {
    const { inaltime: H, limbi = 3, vant = 0 } = c;
    const lim: Limba[] = Array.from({ length: limbi }, (_, i) => {
      const cota = H * COTE[i] * (0.92 + rand() * 0.16);
      return {
        u: vant + ASEZARE[i] + (rand() - 0.5) * 0.5,
        lat: 0.62 + rand() * 0.45,
        H: cota,
        intarziere: rand() * 0.09,
        rasucire: (i % 2 ? -1 : 1) * (0.15 + rand() * 0.3),
        rasfrangere: (0.1 + rand() * 0.3) * Math.min(1, cota / 1.4),
        varf: Math.sqrt((2 * cota) / GRAVITATIE),
      };
    });
    return { ...c, n, lim, picaturi: [] };
  });

  /** Forma coroanei la momentul `t`: tabele pe unghi, ca fiecare punct să coste puțin. */
  function forma(c: Coroane, t: number) {
    const { raza, inaltime: H, fusta = 0.6, de = 0, arc = Math.PI * 2, evazare = 0.3, vant = 0, n } = c;
    const sus = new Float32Array(CASUTE);
    const baza = new Float32Array(CASUTE);
    const indoire = new Float32Array(CASUTE);
    const rasucire = new Float32Array(CASUTE);
    for (let i = 0; i < CASUTE; i++) {
      const u = (i / CASUTE) * Math.PI * 2;
      const rel = (((u - de) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const inArc = arc >= Math.PI * 2 ? 1 : rel <= arc ? Math.min(1, Math.min(rel, arc - rel) / 0.6) : 0;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      // pornirea e inegală de la un loc la altul: nu iese un zid drept din apă
      const tl = t - 0.15 * (0.5 + 0.5 * zgomot(cu * 2.3 + n * 7, su * 2.3)) - 0.03 * zgomot(cu * 8, su * 8 + n);
      const margine = 1 + 0.3 * zgomot(cu * 3.1 + n, su * 3.1 + 5) + 0.14 * zgomot(cu * 9 + n, su * 9);
      const creste = 1 + 0.16 * Math.max(0, zgomot(cu * 17 + n * 2, su * 17)) - 0.05;
      // spre piatră și bidon pânza e mai joasă
      const parte = 0.72 + 0.28 * Math.cos(u - vant);
      let h = zbor(fusta * margine * parte, tl);
      let indoit = 0;
      let rasucit = 0;
      for (const l of c.lim) {
        const delta = unghiIntre(u, l.u);
        const b = Math.max(0, 1 - (Math.sqrt(delta * delta + 0.012) - 0.11) / l.lat) ** 1.55;
        if (b <= 0) continue;
        const tl2 = t - l.intarziere;
        // după vârf limba se prăbușește mai repede decât a urcat: se desface în picături
        const cota = tl2 <= l.varf ? zbor(l.H, tl2) : l.H * Math.max(0, 1 - ((tl2 - l.varf) / (l.varf * 0.85)) ** 2);
        const zdrente = 1 + 0.17 * zgomot(u * 23 + l.u * 3, n) * b;
        h = Math.max(h, h + Math.max(0, cota * (0.9 + 0.1 * margine) * zdrente - h) * b);
        indoit += l.rasfrangere * b;
        rasucit += l.rasucire * b;
      }
      sus[i] = h * creste * inArc;
      baza[i] = raza * (1 + 0.14 * zgomot(cu * 2.1 + n * 3, su * 2.1) + 0.06 * zgomot(cu * 6, su * 6 + n)) * (1 + 0.22 * Math.min(1, t)) * (0.55 + 0.45 * lin(0, 0.3, t));
      indoire[i] = indoit;
      rasucire[i] = rasucit;
    }
    const razaLa = (i: number, y: number) => {
      const k = y / Math.max(0.25, sus[i]);
      return baza[i] + evazare * y * 0.55 + indoire[i] * k * k * Math.sqrt(Math.max(0, k));
    };
    /** Unghiul din pânză care ajunge, răsucit, la unghiul `u` din lume, la înălțimea `y`. */
    const local = (u: number, y: number) => u - rasucire[casuta(u)] * (y / H) ** 2;
    /** Un punct de pe margine, în lume. */
    const punct = (s: number, y: number) => {
      const i = casuta(s);
      const a = s + rasucire[i] * (y / H) ** 2;
      const R = razaLa(i, y);
      return new Vector3(c.x + Math.cos(a) * R, y, c.z + Math.sin(a) * R);
    };
    return { sus, razaLa, local, punct };
  }

  const radial = (u: number) => new Vector3(Math.cos(u), 0, Math.sin(u));

  /** Viteza marginii în punctul `s`: cu ea pleacă ce se desprinde de acolo. */
  function desprins(c: Coroane, s: number, te: number) {
    const inainte = forma(c, te - 0.012);
    const dupa = forma(c, te + 0.012);
    const i = casuta(s);
    const acum = forma(c, te);
    const h = acum.sus[i];
    if (h < 0.08) return null;
    return { o: acum.punct(s, h), vy: (dupa.sus[i] - inainte.sus[i]) / 0.024 };
  }

  // picăturile: stropi de pe margine, pânza care se desface, vârfurile rupte
  for (const c of toate) {
    const { de = 0, arc = Math.PI * 2, stropi: numar = 60 } = c;
    // ce n-ar ajunge înapoi în apă până la capătul filmului nu pornește
    const adauga = (s: Strop) => cade(s) < ULTIMA && liber(s.o, s.v) && c.picaturi.push(s);
    for (let i = 0; i < numar; i++) {
      const lim = c.lim[Math.floor(rand() * c.lim.length)];
      const s = lim && rand() < 0.6 ? lim.u + (rand() - 0.5) * lim.lat * 1.2 : de + rand() * arc;
      const te = 0.08 + rand() * 0.55;
      const d = desprins(c, s, te);
      if (!d) continue;
      const v = radial(s)
        .multiplyScalar(0.15 + rand() * 0.95)
        .add(new Vector3((rand() - 0.5) * 0.7, Math.max(0, d.vy) * (0.7 + rand() * 0.55) + rand() * 0.5, (rand() - 0.5) * 0.7));
      adauga({ t0: te, o: d.o, v, raza: 0.008 + rand() ** 2.6 * 0.03, lungire: 1 + rand() * 0.22 });
    }
    for (const l of c.lim) {
      // aruncate din vârf cât limba încă urcă: ajung puțin mai sus decât ea
      for (let i = 0; i < 8; i++) {
        const s = l.u + (rand() - 0.5) * 0.34;
        const te = l.intarziere + l.varf * (0.25 + rand() * 0.6);
        const d = desprins(c, s, te);
        if (!d) continue;
        const v = radial(s)
          .multiplyScalar(0.1 + rand() * 0.6)
          .add(new Vector3((rand() - 0.5) * 0.4, Math.max(0, d.vy) * (1.04 + rand() * 0.22) + rand() * 0.3, (rand() - 0.5) * 0.4));
        adauga({ t0: te, o: d.o, v, raza: 0.011 + rand() ** 1.8 * 0.027, lungire: 1 + rand() * 0.28 });
      }
      // când limba se întoarce, partea ei de sus se rupe în bucăți inegale
      for (let i = 0; i < 9; i++) {
        const s = l.u + (rand() - 0.5) * l.lat * 0.9;
        const te = l.intarziere + l.varf * (0.95 + rand() * 0.55);
        const d = desprins(c, s, l.intarziere + l.varf);
        if (!d) continue;
        const jos = 0.55 + rand() * 0.45;
        const o = d.o.clone();
        o.y *= jos * Math.max(0.35, 1 - ((te - l.intarziere - l.varf) / (l.varf * 0.85)) ** 2);
        const v = radial(s)
          .multiplyScalar(0.2 + rand() * 0.7)
          .add(new Vector3((rand() - 0.5) * 0.4, (rand() - 0.4) * 1.1, (rand() - 0.5) * 0.4));
        adauga({ t0: te, o, v, raza: 0.012 + rand() ** 1.6 * 0.03, lungire: 1 + rand() * 0.3 });
      }
    }
  }

  /** Firul scurt din vârful unei limbi; după ce se rupe rămân picăturile lui. */
  function varfuri(c: Coroane, l: Limba, fi: ReturnType<typeof forma>, t: number) {
    const tl = t - l.intarziere;
    const h = fi.sus[casuta(l.u)];
    const rupere = l.varf * (0.58 + 0.24 * Math.abs(zgomot(l.u * 5, c.n)));
    const lungime = 0.16 + 0.24 * Math.min(1, l.H / 2);
    const directie = radial(l.u + l.rasucire)
      .multiplyScalar(0.35 + l.rasfrangere * 0.8)
      .add(new Vector3(0, 1, 0))
      .normalize();
    const punctFir = (varf: Vector3, m: number, lung: number) => {
      const p = varf.clone().addScaledVector(directie, lung * m);
      p.addScaledVector(radial(l.u), 0.1 * lung * m * m * 3);
      p.addScaledVector(radial(l.u + Math.PI / 2), Math.sin(m * 3.6 + l.u * 3) * 0.035);
      return p;
    };
    let fir: { puncte: Vector3[]; raze: number[] } | null = null;
    const picaturi: Picatura[] = [];
    if (tl > 0.05 && t < l.intarziere + rupere && h > 0.3) {
      const lung = lungime * lin(0.05, rupere * 0.75, tl);
      const varf = fi.punct(l.u, h - 0.05);
      const gat = lin(rupere * 0.55, rupere, tl);
      const puncte = Array.from({ length: 15 }, (_, i) => punctFir(varf, i / 14, lung));
      const raze = puncte.map((_, i) => {
        const m = i / 14;
        // neted jos; gâtuiri numai spre vârf, chiar înainte să cedeze
        const ciupit = 1 - gat * 0.6 * lin(0.45, 0.65, m) * Math.max(0, Math.sin(m * 17 + l.u)) ** 2;
        return Math.max(0.0105, (0.05 * (1 - m) ** 1.3 + 0.012) * ciupit);
      });
      raze[14] = 0.024;
      fir = { puncte, raze };
    } else if (tl >= rupere) {
      const la = forma(c, l.intarziere + rupere);
      const sus = la.sus[casuta(l.u)];
      if (sus > 0.3) {
        const varf = la.punct(l.u, sus - 0.05);
        const vy = Math.max(0, Math.sqrt(2 * GRAVITATIE * l.H) - GRAVITATIE * rupere);
        const dt = tl - rupere;
        for (const [m, raza, plus] of [
          [0.22, 0.019, -0.1],
          [0.55, 0.027, 0.35],
          [0.92, 0.017, 0.55],
          [1.2, 0.033, 1.05],
          [1.55, 0.015, 1.3],
        ]) {
          const v = radial(l.u).multiplyScalar(0.2 + 0.4 * m);
          v.y = vy + plus;
          const p = punctFir(varf, m, lungime).addScaledVector(v, dt);
          p.y -= (GRAVITATIE / 2) * dt * dt;
          v.y -= GRAVITATIE * dt;
          if (p.y <= 0.02 || !accepta(p) || ocupat(p)) continue;
          const lungire = 1 + Math.max(0, 0.4 - dt) * 1.1 + 0.12 * Math.sin(dt * 19 + m * 9);
          picaturi.push({ pozitie: p, directie: v, raza, lungire });
        }
      }
    }
    return { fir, picaturi };
  }

  function coroana(camp: Camp, c: Coroane, t: number, fi: ReturnType<typeof forma>) {
    const { sus, razaLa, local, punct } = fi;
    const { n, de = 0, arc = Math.PI * 2, raza, evazare = 0.3 } = c;
    const maxim = sus.reduce((m, v) => Math.max(m, v), 0);
    if (maxim < 0.04) return;
    const gaurit = lin(0.45, 1.05, t);
    camp.panza(
      c.x,
      c.z,
      raza * 0.45,
      raza * 1.6 + evazare * maxim + 0.55,
      (d, u) => {
        let inalt = 0;
        // răsucirea mută unghiul cu înălțimea: coloana urcă până la cel mai înalt vecin
        for (const da of [-0.25, 0, 0.25]) inalt = Math.max(inalt, sus[casuta(u + da)]);
        if (inalt < 0.04) return null;
        const cu = Math.cos(u);
        const su = Math.sin(u);
        return {
          sus: inalt,
          distanta: (y) => {
            const s = local(u, y);
            const i = casuta(s);
            const h = sus[i];
            if (h < 0.04) return 1;
            const yy = Math.max(0, Math.min(y, h));
            const R = razaLa(i, yy) + 0.028 * zgomot(cu * 5 + n + yy * 2, su * 5 + yy * 3.5 - t * 2.4) + 0.012 * zgomot(cu * 15 + yy * 9, su * 15);
            if (Math.abs(d - R) > 0.2) return 1;
            const k = yy / h;
            // groasă la picior, tot mai subțire spre margine, cu cute care curg în sus
            const grosime =
              (0.0125 + 0.036 * (1 - k) ** 1.7) * (1 + 0.42 * zgomot(s * 9 + n, y * 7 - t * 4.5)) + Math.max(0, 0.1 - yy) * 0.45;
            const inclinare = (evazare * 0.55 + (razaLa(i, yy + 0.02) - razaLa(i, yy) - evazare * 0.011) / 0.02) ** 2;
            const radialD = Math.abs(d - R) / Math.sqrt(1 + Math.min(3, inclinare));
            if (y > h) return Math.hypot(radialD, y - h) - grosime;
            // găurile apar în partea de mijloc, când pânza se întinde și cedează
            let gaura = 0;
            if (gaurit > 0 && k > 0.18 && k < 0.88) {
              const v = zgomot(s * 8 + n * 3, y * 6 - t * 1.6) + 0.45 * zgomot(s * 19, y * 14 - t * 3);
              const prag = 1.2 - 1.05 * gaurit;
              gaura = lin(prag - 0.1, prag + 0.1, v) * 0.07;
            }
            return radialD - grosime + gaura;
          },
        };
      },
      0.018,
    );

    // tivul: un cordon neregulat pe marginea de sus
    const M = Math.round(300 * Math.min(1, arc / (Math.PI * 2)));
    let puncte: Vector3[] = [];
    let raze: number[] = [];
    const incheie = () => {
      if (puncte.length > 1) camp.fir(puncte, raze, 0.02);
      puncte = [];
      raze = [];
    };
    for (let k = 0; k <= M; k++) {
      const s = de + (arc * k) / M;
      const h = sus[casuta(s)];
      // unde pânza s-a desfăcut, tivul nu mai e întreg
      const rupt = gaurit > 0.15 && zgomot(s * 7 + n * 11, t * 1.5) > 0.75 - gaurit * 0.9;
      if (h < 0.06 || rupt) {
        incheie();
        continue;
      }
      puncte.push(punct(s, h));
      raze.push(0.015 + 0.01 * Math.abs(zgomot(s * 8 + n, t * 2)) + 0.022 * Math.max(0, zgomot(s * 21, n + 3)) ** 2);
    }
    incheie();

    // dinți scurți pe tiv, între limbi
    for (let k = 0; k < 19; k++) {
      const s = de + (arc * (k + 0.8 * Math.abs(zgomot(k * 3.7, n)))) / 19;
      const h = sus[casuta(s)];
      if (h < 0.15 || t > 0.75) continue;
      const lung = (0.03 + 0.26 * Math.abs(zgomot(k * 9.1, n + 2)) ** 1.5) * lin(0.05, 0.4, t) * (1 - lin(0.55, 0.75, t));
      const a = punct(s, h - 0.02);
      const dir = radial(s)
        .multiplyScalar(0.35)
        .add(new Vector3(0, 1, 0))
        .normalize();
      const varf = a.clone().addScaledVector(dir, lung).addScaledVector(radial(s + Math.PI / 2), 0.25 * lung * zgomot(k, n));
      camp.fir([a, a.clone().addScaledVector(dir, lung * 0.55), varf], [0.028, 0.012, 0.018], 0.028);
    }

    // boțuri de apă la picior, ca baza să nu fie o linie
    const activ = lin(0, 0.14, t) * (1 - lin(0.75, 1.25, t));
    for (let k = 0; k < 14 && activ > 0; k++) {
      const s = de + arc * (k / 14 + 0.04 * zgomot(k * 5.3, n));
      const marime = (0.035 + 0.055 * Math.abs(zgomot(k * 2.9, n + 8))) * activ;
      const i = casuta(s);
      const R = razaLa(i, 0) + 0.09 * zgomot(k * 4.1, n + 4);
      const o = new Vector3(c.x + Math.cos(s) * R, 0.012, c.z + Math.sin(s) * R);
      const lat = marime * 1.7;
      camp.adauga(o.clone().subScalar(lat), o.clone().addScalar(lat), 0.05, (x, y, z) => Math.hypot((x - o.x) / 1.6, y - o.y, (z - o.z) / 1.6) - marime);
    }
  }

  function laMomentul(t: number, { pas = 0.012, grupuri = 2 } = {}): Parte[] {
    return Array.from({ length: grupuri }, (_, grup) => {
      const picaturi: Picatura[] = [];
      const fire: { puncte: Vector3[]; raze: number[] }[] = [];
      const panze: { c: Coroane; fi: ReturnType<typeof forma> }[] = [];
      const min = new Vector3(Infinity, Infinity, Infinity);
      const max = new Vector3(-Infinity, -Infinity, -Infinity);

      for (const c of toate) {
        if (c.grup !== grup) continue;
        for (const s of c.picaturi) {
          const dt = t - s.t0;
          if (dt <= 0) continue;
          const p = s.o.clone().addScaledVector(s.v, dt);
          p.y -= (GRAVITATIE / 2) * dt * dt;
          if (p.y <= 0.015) continue;
          const v = s.v.clone();
          v.y -= GRAVITATIE * dt;
          picaturi.push({ pozitie: p, directie: v, raza: s.raza, lungire: s.lungire });
        }
        if (t <= 0) continue;
        const fi = forma(c, t);
        const maxim = fi.sus.reduce((m, v) => Math.max(m, v), 0);
        for (const l of c.lim) {
          const varf = varfuri(c, l, fi, t);
          picaturi.push(...varf.picaturi);
          if (varf.fir) fire.push(varf.fir);
        }
        if (maxim < 0.04) continue;
        panze.push({ c, fi });
        // cutia câmpului: pe unde trec piciorul și marginea, plus boțurile și tivul
        const { de = 0, arc = Math.PI * 2 } = c;
        for (let k = 0; k <= 96; k++) {
          const s = de + (arc * k) / 96;
          for (const y of [0, fi.sus[casuta(s)]]) {
            const p = fi.punct(s, y);
            min.min(p.clone().subScalar(0.24));
            max.max(p.addScalar(0.24));
          }
        }
      }
      for (const fir of fire) {
        for (const p of fir.puncte) {
          min.min(p);
          max.max(p);
        }
      }
      if (min.x > max.x) return { panze: null, picaturi };
      min.subScalar(0.08);
      max.addScalar(0.08);
      min.y = -0.06;
      const camp = new Camp(min, max, pas);
      for (const { c, fi } of panze) coroana(camp, c, t, fi);
      for (const fir of fire) camp.fir(fir.puncte, fir.raze, 0.035);
      return { panze: camp.geometrie(), picaturi };
    });
  }

  // unde cade înapoi fiecare bucată mai mare și picioarele limbilor prăbușite
  const caderi: Cadere[] = [];
  for (const c of toate) {
    for (const s of c.picaturi) {
      if (s.raza < 0.022) continue;
      const durata = cade(s) - s.t0;
      caderi.push({ grup: c.grup, t: s.t0 + durata, x: s.o.x + s.v.x * durata, z: s.o.z + s.v.z * durata, tarie: s.raza * 0.45 });
    }
    for (const l of c.lim) {
      const d = radial(l.u).multiplyScalar(c.raza * 1.25);
      caderi.push({ grup: c.grup, t: l.intarziere + l.varf * 1.8, x: c.x + d.x, z: c.z + d.z, tarie: 0.022 });
    }
  }
  caderi.sort((a, b) => a.t - b.t);

  return { laMomentul, caderi };
}
