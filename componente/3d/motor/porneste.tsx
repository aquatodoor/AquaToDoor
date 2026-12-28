/**
 * Intrarea în codul 3D, încărcat separat (componente/3d/PornitorScena.tsx):
 * pânza, rădăcina react-three-fiber, cursorul și oprirea când scena nu se vede.
 * Fără <Canvas>, care ar aduce tot three în pachet (docs/arhitectura.md, D7).
 */
import { createRoot } from "@react-three/fiber";
import { LinearFilter, PerspectiveCamera, Texture, Vector3, Vector4, VideoTexture } from "three";
import erouInalt from "@/resurse/randari/erou-inalt-masti.webp";
import erouInaltPlaca from "@/resurse/randari/erou-inalt-placa.webp";
import erouLat from "@/resurse/randari/erou-lat-masti.webp";
import erouLatPlaca from "@/resurse/randari/erou-lat-placa.webp";
import caustice from "@/resurse/randari/erou-caustice.webp";
import scena from "@/resurse/randari/erou-scena.json";
import erouPanoramic from "@/resurse/randari/erou-panoramic-masti.webp";
import erouPanoramicPlaca from "@/resurse/randari/erou-panoramic-placa.webp";
import { creeazaRedare, type FilmStrop } from "./filme";
import { Izvor, type Cadru, type Cerere } from "./Izvor";

const STRATURI: Record<Cadru, { masti: string; placa: string }> = {
  lat: { masti: erouLat.src, placa: erouLatPlaca.src },
  panoramic: { masti: erouPanoramic.src, placa: erouPanoramicPlaca.src },
  inalt: { masti: erouInalt.src, placa: erouInaltPlaca.src },
};

// filmele stropilor, din stânga și din dreapta; cadrul panoramic le folosește pe ale celui lat
const FILME = {
  lat: [
    new URL("../../../resurse/randari/erou-lat-strop-0.mp4", import.meta.url),
    new URL("../../../resurse/randari/erou-lat-strop-1.mp4", import.meta.url),
  ],
  inalt: [
    new URL("../../../resurse/randari/erou-inalt-strop-0.mp4", import.meta.url),
    new URL("../../../resurse/randari/erou-inalt-strop-1.mp4", import.meta.url),
  ],
};

/** Cadrul panoramic e cel lat prelungit în lături, în jurul axei obiectivului (68% din lățime). */
function locInCadru(cadru: Cadru, [x, y, w, h]: number[]): number[] {
  return cadru === "panoramic" ? [0.68 + (x - 0.68) * 0.5, y, w * 0.5, h] : [x, y, w, h];
}

/**
 * Filmul unui strop, adus până la primul cadru. Aruncă dacă browserul nu îl
 * redă singur (economie de baterie): atunci rămâne fotografia.
 */
async function incarcaFilm(url: string): Promise<HTMLVideoElement> {
  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  await video.play();
  video.pause();
  if (video.currentTime > 0) {
    await new Promise((gata) => {
      video.addEventListener("seeked", gata, { once: true });
      video.currentTime = 0;
    });
  }
  return video;
}

function texturaFilm(video: HTMLVideoElement): VideoTexture {
  const textura = new VideoTexture(video);
  textura.flipY = false;
  textura.generateMipmaps = false;
  textura.minFilter = LinearFilter;
  // filmul stă pe loc: primul cadru trebuie cerut anume, la fel cel de după o mutare
  textura.needsUpdate = true;
  video.addEventListener("seeked", () => (textura.needsUpdate = true));
  return textura;
}

/** Ce cadru arată acum `<picture>`, după proporția imaginii încărcate. */
export function cadrulImaginii(img: HTMLImageElement): Cadru {
  const raport = img.naturalWidth / img.naturalHeight;
  return raport > 3 ? "panoramic" : raport > 1.5 ? "lat" : "inalt";
}

async function incarca(url: string): Promise<Texture> {
  const imagine = new Image();
  imagine.decoding = "async";
  imagine.src = url;
  await imagine.decode();
  const textura = new Texture(imagine);
  // coordonatele din shadere au originea sus, ca în imagine
  textura.flipY = false;
  textura.generateMipmaps = false;
  textura.minFilter = LinearFilter;
  textura.needsUpdate = true;
  return textura;
}

/** `object-position` în pixeli față de spațiul rămas. */
const pozitie = (valoare: string, liber: number) =>
  valoare.endsWith("%") ? (parseFloat(valoare) / 100) * liber : parseFloat(valoare);

export type Optiuni = {
  /** Elementul în care stă pânza; acoperă același părinte ca fotografia. */
  gazda: HTMLElement;
  img: HTMLImageElement;
  semnal: AbortSignal;
  laPrimulCadru: () => void;
  /** Dispozitivul nu ține pasul sau contextul grafic s-a pierdut: rămâne fotografia. */
  laRenuntare: () => void;
  /** Numai în teste: cadența mică nu duce la fotografie. */
  ignoraCadenta?: boolean;
};

export async function porneste({ gazda, img, semnal, laPrimulCadru, laRenuntare, ignoraCadenta }: Optiuni): Promise<() => void> {
  const cadru = cadrulImaginii(img);
  const alFilmului = cadru === "inalt" ? "inalt" : "lat";
  const [foto, faraStropi, masti, lumina, ...videouri] = await Promise.all([
    incarca(img.currentSrc),
    incarca(STRATURI[cadru].placa),
    incarca(STRATURI[cadru].masti),
    incarca(caustice.src),
    ...FILME[alFilmului].map((url) => incarcaFilm(url.href)),
  ] as const);
  const stropi = (videouri as HTMLVideoElement[]).map((video, i) => {
    const { loc, caderi, centru } = scena.cadre[alFilmului].stropi[i];
    return { video, caderi, centru, loc: locInCadru(cadru, loc), textura: texturaFilm(video) } satisfies FilmStrop & { textura: VideoTexture };
  });
  const redare = creeazaRedare(stropi, (stari) => (gazda.dataset.stropi = stari.join(" ")), laRenuntare);
  const elibereaza = () => {
    [foto, faraStropi, masti, lumina].forEach((t) => t.dispose());
    for (const { video, textura } of stropi) {
      textura.dispose();
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
  };
  if (semnal.aborted) {
    elibereaza();
    return () => {};
  }

  const panza = document.createElement("canvas");
  panza.setAttribute("aria-hidden", "true");
  panza.style.position = "absolute";
  gazda.append(panza);

  // rezoluția: cât ecranul (altfel imaginea s-ar înmuia la pornire), dar nu peste 3x și ~3,5 milioane de pixeli
  const marime = { width: 0, height: 0 };
  const asezare = new Vector4(0, 0, 1, 1);
  const treapta = () => Math.max(1, Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(3_500_000 / (marime.width * marime.height || 1))));

  const aseaza = () => {
    // dimensiuni exacte: offsetHeight rotunjește, iar la înălțimi fracționare pânza ar luneca un pixel
    const loc = img.getBoundingClientRect();
    const parinte = gazda.getBoundingClientRect();
    const [stanga, sus, w, h] = [loc.left - parinte.left, loc.top - parinte.top, loc.width, loc.height];
    marime.width = w;
    marime.height = h;
    Object.assign(panza.style, { left: `${stanga}px`, top: `${sus}px`, width: `${w}px`, height: `${h}px` });
    // proporția fișierului încărcat: naturalWidth e împărțit la densitate și rotunjit
    const { naturalWidth: latimeFisier, naturalHeight: inaltimeFisier } = foto.image as HTMLImageElement;
    const scara = Math.max(w / latimeFisier, h / inaltimeFisier);
    const [px = "50%", py = "50%"] = getComputedStyle(img).objectPosition.split(" ");
    const lat = latimeFisier * scara;
    const inalt = inaltimeFisier * scara;
    asezare.set(pozitie(px, w - lat) / w, pozitie(py, h - inalt) / h, lat / w, inalt / h);
  };
  aseaza();

  const radacina = createRoot(panza);
  let redusa = false;
  await radacina.configure({
    gl: { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" },
    flat: true,
    dpr: treapta(),
    frameloop: "always",
    size: { ...marime, top: 0, left: 0 },
  });

  const cereri: Cerere[] = [];
  let camera: PerspectiveCamera | null = null;
  let oprit = false;
  const retineCamera = (c: PerspectiveCamera) => (camera = c);

  let pornire = 0;
  const depozit = radacina.render(
    <Izvor
      cadru={cadru}
      foto={foto}
      faraStropi={faraStropi}
      masti={masti}
      caustice={lumina}
      stropi={stropi}
      redare={redare}
      asezare={asezare}
      cereri={cereri}
      laCamera={retineCamera}
      laPrimulCadru={() => {
        laPrimulCadru();
        // stropii pornesc după topirea de 2500 ms din PornitorScena: mai devreme, cel din
        // fotografie s-ar vedea semitransparent peste cel care cade
        pornire = window.setTimeout(redare.porneste, 2600);
      }}
      laCalitate={(sens, cadre) => {
        // o singură treaptă în jos: sub ea apa ar arăta mai moale decât fotografia
        if (sens === "coboara" && redusa && cadre < 40 && !ignoraCadenta) return laRenuntare();
        redusa = sens === "coboara";
        depozit.getState().setDpr(redusa ? Math.max(1, treapta() * 0.75) : treapta());
      }}
    />,
  );

  // cursorul și atingerea lasă cercuri pe apă
  const sectiune = gazda.closest("section") ?? gazda;
  const raza = new Vector3();
  let ultimul: { x: number; z: number } | null = null;
  const atinge = (e: PointerEvent) => {
    if (!camera) return;
    const c = panza.getBoundingClientRect();
    const u = ((e.clientX - c.left) / c.width - asezare.x) / asezare.z;
    const v = ((e.clientY - c.top) / c.height - asezare.y) / asezare.w;
    raza.set(u * 2 - 1, 1 - v * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    if (raza.y > -0.02) return;
    const t = -camera.position.y / raza.y;
    const x = camera.position.x + raza.x * t;
    const z = camera.position.z + raza.z * t;
    const apasare = e.type === "pointerdown";
    if (!apasare && ultimul && Math.hypot(x - ultimul.x, z - ultimul.z) < 0.22) return;
    ultimul = { x, z };
    if (cereri.length < 24) cereri.push(apasare ? { x, z, raza: 0.3, tarie: 0.13 } : { x, z, raza: 0.24, tarie: 0.05 });
  };
  sectiune.addEventListener("pointermove", atinge as EventListener, { passive: true });
  sectiune.addEventListener("pointerdown", atinge as EventListener, { passive: true });

  // randarea se oprește când scena nu se vede
  let peEcran = true;
  const reglare = () => {
    const vizibila = peEcran && !document.hidden;
    depozit.getState().setFrameloop(vizibila ? "always" : "never");
    redare.suspenda(!vizibila);
  };
  const vizibil = new IntersectionObserver(([intrare]) => {
    peEcran = intrare.isIntersecting;
    gazda.dataset.randare = peEcran ? "activa" : "oprita";
    reglare();
  });
  vizibil.observe(img);
  document.addEventListener("visibilitychange", reglare);

  const redimensionare = new ResizeObserver(() => {
    aseaza();
    if (marime.width && marime.height) depozit.getState().setSize(marime.width, marime.height);
  });
  redimensionare.observe(img);

  const pierdut = (e: Event) => {
    e.preventDefault();
    laRenuntare();
  };
  panza.addEventListener("webglcontextlost", pierdut);

  return () => {
    if (oprit) return;
    oprit = true;
    clearTimeout(pornire);
    panza.removeEventListener("webglcontextlost", pierdut);
    sectiune.removeEventListener("pointermove", atinge as EventListener);
    sectiune.removeEventListener("pointerdown", atinge as EventListener);
    document.removeEventListener("visibilitychange", reglare);
    vizibil.disconnect();
    redimensionare.disconnect();
    // rădăcina se demontează mai târziu; fără oprirea buclei ar mai desena un cadru din filme deja golite
    depozit.getState().setFrameloop("never");
    radacina.unmount();
    elibereaza();
    panza.remove();
    delete gazda.dataset.randare;
    delete gazda.dataset.stropi;
  };
}
