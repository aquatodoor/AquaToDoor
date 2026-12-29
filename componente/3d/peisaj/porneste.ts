/**
 * Motorul scenelor: o singură fotografie randată, desenată cu adâncime. WebGL
 * direct, deci câțiva KB. Camera se mișcă puțin la derulare și după
 * cursor, iar primul plan alunecă față de munți; apa care curge e un film randat
 * din aceeași scenă. Se descarcă numai când secțiunea e aproape de ecran.
 */
import { peisaje, type NumeScena } from "./peisaje";
import { APA, PUNCTE, VARFURI } from "./shadere";

export type OptiuniPeisaj = {
  peisaj: NumeScena;
  gazda: HTMLElement;
  img: HTMLImageElement;
  semnal: AbortSignal;
  laPrimulCadru: () => void;
  laRenuntare: () => void;
  ignoraCadenta?: boolean;
};

/** Pixeli desenați cel mult: peste atât, diferența nu se mai vede, iar telefonul se încălzește. */
const PIXELI = 2_600_000;

async function imagine(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  return img;
}

/** Filmul apei. Aruncă dacă browserul nu îl redă singur: atunci rămâne fotografia. */
async function deschideFilm(url: string): Promise<HTMLVideoElement> {
  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  await video.play();
  return video;
}

function program(gl: WebGL2RenderingContext, puncte: string): WebGLProgram {
  const p = gl.createProgram();
  for (const [tip, sursa] of [
    [gl.VERTEX_SHADER, VARFURI],
    [gl.FRAGMENT_SHADER, puncte],
  ] as const) {
    const s = gl.createShader(tip)!;
    gl.shaderSource(s, sursa);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "shaderul nu s-a compilat");
  return p;
}

const pozitie = (valoare: string, liber: number) => (valoare.endsWith("%") ? (parseFloat(valoare) / 100) * liber : parseFloat(valoare));

export async function porneste({ peisaj, gazda, img, semnal, laPrimulCadru, laRenuntare, ignoraCadenta }: OptiuniPeisaj): Promise<() => void> {
  const date = peisaj === "subsol" ? null : peisaje[peisaj];
  const raport = img.naturalWidth / img.naturalHeight;
  const strat = date && (raport > 3 && date.panoramic ? date.panoramic : raport > 1 ? date.lat : date.inalt);
  const [foto, harta, video] = await Promise.all([
    imagine(img.currentSrc),
    strat && imagine(strat.harta),
    strat?.film ? deschideFilm(strat.film.url) : null,
  ]);
  const inchideFilm = () => {
    if (!video) return;
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
  if (semnal.aborted) {
    inchideFilm();
    return () => {};
  }

  const panza = document.createElement("canvas");
  panza.setAttribute("aria-hidden", "true");
  panza.style.position = "absolute";
  const gl = panza.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) {
    inchideFilm();
    throw new Error("fără WebGL2");
  }
  gazda.append(panza);

  const p = program(gl, date ? PUNCTE : APA);
  gl.useProgram(p);
  const varfuri = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, varfuri);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(p, "p"));
  gl.vertexAttribPointer(gl.getAttribLocation(p, "p"), 2, gl.FLOAT, false, 0, 0);
  const loc = (nume: string) => gl.getUniformLocation(p, nume);
  const u = { privire: loc("privire"), timp: loc("timp"), crestere: loc("crestere"), asezare: loc("asezare") };

  const textura = (unitate: number, nume: string, sursa: TexImageSource, mipmap = false) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unitate);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sursa);
    if (mipmap) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(loc(nume), unitate);
    return t;
  };
  const texturi = [textura(0, "foto", foto, true)];
  if (harta) texturi.push(textura(1, "harta", harta));
  if (video) texturi.push(textura(2, "film", video));
  gl.uniform4fv(loc("locFilm"), strat?.film?.loc ?? [0, 0, 1, 1]);
  gl.uniform1f(loc("areFilm"), video ? 1 : 0);
  gl.uniform1f(loc("raport"), foto.naturalWidth / foto.naturalHeight);
  if (date) for (const nume of ["adancime", "fund", "vant", "nori", "unde"] as const) gl.uniform1f(loc(nume), date[nume]);

  // aceeași așezare ca `object-fit: cover` al fotografiei; la subsol fotografia iese mult
  // din fâșie, deci pânza acoperă numai fâșia
  let calitate = 1;
  const aseaza = () => {
    const cadru = img.getBoundingClientRect();
    const parinte = gazda.getBoundingClientRect();
    const fereastra = date ? cadru : parinte;
    const { width: w, height: hh } = fereastra;
    if (!w || !hh) return;
    Object.assign(panza.style, { left: `${fereastra.left - parinte.left}px`, top: `${fereastra.top - parinte.top}px`, width: `${w}px`, height: `${hh}px` });
    const densitate = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXELI / (w * hh))) * calitate;
    panza.width = Math.round(w * densitate);
    panza.height = Math.round(hh * densitate);
    gl.viewport(0, 0, panza.width, panza.height);
    if (!date) {
      gl.uniform4f(u.asezare, (cadru.left - parinte.left) / w, (cadru.top - parinte.top) / hh, cadru.width / w, cadru.height / hh);
      return;
    }
    const scara = Math.max(w / foto.naturalWidth, hh / foto.naturalHeight);
    const [lat, inalt] = [foto.naturalWidth * scara, foto.naturalHeight * scara];
    const [px = "50%", py = "50%"] = getComputedStyle(img).objectPosition.split(" ");
    gl.uniform4f(u.asezare, pozitie(px, w - lat) / w, pozitie(py, hh - inalt) / hh, lat / w, inalt / hh);
  };
  aseaza();
  const marime = new ResizeObserver(aseaza);
  marime.observe(img);

  const tinta = { x: 0, y: 0 };
  const privire = { x: 0, y: 0 };
  const sectiune = gazda.closest("section") ?? gazda;
  const cursor = (e: Event) => {
    const { clientX, clientY, pointerType } = e as PointerEvent;
    if (pointerType === "touch") return;
    const c = panza.getBoundingClientRect();
    tinta.x = ((clientX - c.left) / c.width - 0.5) * 2;
    tinta.y = ((clientY - c.top) / c.height - 0.5) * 2;
  };
  const plecat = () => Object.assign(tinta, { x: 0, y: 0 });
  sectiune.addEventListener("pointermove", cursor, { passive: true });
  sectiune.addEventListener("pointerleave", plecat);

  let cerere = 0;
  let timp = 0;
  let trecut = 0;
  let primul = true;
  let cadre = 0;
  let durata = 0;
  let momentFilm = -1;

  const cadenta = (pas: number) => {
    if (ignoraCadenta || timp < 1) return;
    cadre++;
    durata += pas;
    if (durata < 2) return;
    const peSecunda = cadre / durata;
    cadre = durata = 0;
    if (peSecunda >= 42) return;
    if (calitate < 1) return void laRenuntare();
    calitate = 0.7;
    aseaza();
  };

  const deseneaza = (acum: number) => {
    cerere = requestAnimationFrame(deseneaza);
    const pas = trecut ? (acum - trecut) / 1000 : 0;
    trecut = acum;
    if (pas > 0.5) return;
    timp += pas;
    cadenta(pas);

    const cadru = panza.getBoundingClientRect();
    const derulare = Math.max(-1, Math.min(1, (cadru.top + cadru.height / 2 - innerHeight / 2) / innerHeight));
    const urmarire = 1 - Math.exp(-pas * 2.6);
    privire.x += (tinta.x * 0.75 + Math.sin(timp * 0.31) * 0.3 - privire.x) * urmarire;
    privire.y += (tinta.y * 0.3 - derulare * 0.9 + Math.sin(timp * 0.23 + 1) * 0.12 - privire.y) * urmarire;

    if (video && video.currentTime !== momentFilm && video.readyState >= 2) {
      momentFilm = video.currentTime;
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    }
    gl.uniform2f(u.privire, privire.x, privire.y);
    gl.uniform1f(u.timp, timp);
    // mișcarea crește după topirea din PornitorScena, ca să nu se vadă imaginea dublată
    const c = Math.max(0, Math.min(1, (timp - 0.8) / 3.5));
    gl.uniform1f(u.crestere, c * c * (3 - 2 * c));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (primul) {
      primul = false;
      laPrimulCadru();
    }
  };

  let pornita = false;
  let peEcran = false;
  const reglare = () => {
    const vizibila = peEcran && !document.hidden;
    if (vizibila === pornita) return;
    pornita = vizibila;
    gazda.dataset.randare = vizibila ? "activa" : "oprita";
    if (!vizibila) {
      cancelAnimationFrame(cerere);
      video?.pause();
      return;
    }
    trecut = 0;
    video?.play().catch(() => !semnal.aborted && pornita && laRenuntare());
    cerere = requestAnimationFrame(deseneaza);
  };
  const observator = new IntersectionObserver(([intrare]) => {
    peEcran = intrare.isIntersecting;
    reglare();
  });
  observator.observe(panza);
  document.addEventListener("visibilitychange", reglare);
  const pierdut = (e: Event) => {
    e.preventDefault();
    laRenuntare();
  };
  panza.addEventListener("webglcontextlost", pierdut);

  return () => {
    cancelAnimationFrame(cerere);
    observator.disconnect();
    marime.disconnect();
    document.removeEventListener("visibilitychange", reglare);
    sectiune.removeEventListener("pointermove", cursor);
    sectiune.removeEventListener("pointerleave", plecat);
    panza.removeEventListener("webglcontextlost", pierdut);
    inchideFilm();
    texturi.forEach((t) => gl.deleteTexture(t));
    gl.deleteBuffer(varfuri);
    gl.deleteProgram(p);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    panza.remove();
    delete gazda.dataset.randare;
  };
}
