/**
 * Shaderele scenei izvorului. Peste fotografie se desenează apa în mișcare
 * (din placa randată fără stropi și fără caustice), lumina de pe fund și
 * filmele stropilor. Coordonatele `uv` sunt ale fotografiei, cu originea sus.
 * Culorile vin prin uniforme din config/theme.ts.
 */

/** Unde cade un pixel pe apă și cât îl deplasează undele. */
const UNDE = /* glsl */ `
uniform sampler2D uSim;
uniform vec4 uDomeniu;      // x, z minim; lățime, adâncime
uniform vec2 uCelula;       // o celulă a simulării, în coordonate de textură
uniform mat4 uProiectie;
uniform mat4 uInversa;
uniform vec3 uCamera;
uniform float uTimp;
uniform float uAmp;
uniform float uDetaliu;      // 0 pe treapta redusă: fără undele cele mai mici
uniform vec4 uSosire[2];     // centrul unui strop, când ajunge valul la el, tărie

vec3 directie(vec2 uv) {
  vec4 d = uInversa * vec4(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 1.0, 1.0);
  return normalize(d.xyz / d.w - uCamera);
}

vec2 inImagine(vec3 p) {
  vec4 c = uProiectie * vec4(p, 1.0);
  return vec2(c.x / c.w * 0.5 + 0.5, 0.5 - c.y / c.w * 0.5);
}

/** Un tren de valuri care călătorește: viteza celor reale, cu încetinitorul. */
vec2 val(vec2 p, vec2 spre, float lungime, float panta, float faza) {
  float k = 6.2832 / lungime;
  float w = sqrt(7.6 * k);
  return spre * panta * cos(dot(p, spre) * k - w * uTimp + faza);
}

/** Cercuri care pleacă dintr-un loc și se sting cu depărtarea. */
vec2 inele(vec2 p, vec2 centru, vec2 forma, float raza, float panta, float lungime) {
  vec2 r = (p - centru) / forma;
  float departare = length(r);
  float d = departare - raza;
  if (d < 0.0) return vec2(0.0);
  float tarie = panta * exp(-d / 1.3) * smoothstep(0.0, 0.3, d);
  return (r / max(departare, 0.001)) * tarie * cos(d * 6.2832 / lungime - uTimp * 5.0);
}

/** Vântul prinde apa în pete care se mută: undele nu au peste tot aceeași tărie. */
float pata(vec2 p, float samanta) {
  vec2 q = p - vec2(0.25, 0.6) * uTimp;
  return 0.25 + 0.75 * abs(sin(dot(q, vec2(0.83, 0.31)) + samanta) + sin(dot(q, vec2(-0.27, 0.62)) * 1.3 - samanta * 2.0)) * 0.8;
}

/** Creasta care vine dinspre larg spre piatră (aflată în origine), chiar înaintea stropului. */
vec2 sosire(vec2 p, vec4 s) {
  float ramas = s.z - uTimp;
  if (s.w == 0.0 || ramas > 1.2 || ramas < -0.6) return vec2(0.0);
  vec2 afara = normalize(s.xy);
  vec2 r = p - s.xy;
  float x = (dot(r, afara) - ramas * 1.5) / 0.3;
  float lateral = dot(r, vec2(-afara.y, afara.x));
  float tarie = smoothstep(-0.6, -0.1, ramas) * (1.0 - smoothstep(0.8, 1.2, ramas)) * exp(-lateral * lateral);
  return afara * 0.13 * x * exp(-x * x) * tarie;
}

/** Panta apei în punctul p; marunt = cât din detaliul fin încape într-un pixel. */
vec2 pantaApei(vec2 p, float marunt) {
  // crestele se strâmbă, ca să nu iasă dungi paralele
  vec2 q = p + 0.22 * vec2(sin(p.y * 1.7 + sin(p.x * 0.9)), sin(p.x * 1.3 + 2.0 + sin(p.y * 0.7)));
  // trenurile mari vin spre privitor și spre dreapta: se vede cum trec
  vec2 s = val(q, vec2(0.38, 0.92), 2.3, 0.034, 0.0) * pata(p, 0.4);
  s += val(q, vec2(-0.22, 0.98), 1.45, 0.028, 1.9) * pata(p, 2.1);
  s += val(q, vec2(0.86, 0.51), 0.95, 0.018, 4.1) * pata(p, 3.7);
  if (uDetaliu > 0.5) {
    s += marunt * val(q, vec2(0.12, 0.99), 0.55, 0.016, 2.6) * pata(p, 5.2);
    s += marunt * val(q, vec2(-0.80, 0.60), 0.33, 0.009, 5.3) * pata(p, 1.3);
  }

  // apa care bate în piatră
  s += marunt * inele(p, vec2(0.05, 0.1), vec2(1.3, 0.85), 1.9, 0.045, 0.52);
  s += marunt * (sosire(p, uSosire[0]) + sosire(p, uSosire[1]));

  // ce au lăsat în simulare cursorul și picăturile care cad
  vec2 t = (p - uDomeniu.xy) / uDomeniu.zw;
  if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) {
    float dx = texture2D(uSim, t + vec2(uCelula.x, 0.0)).r - texture2D(uSim, t - vec2(uCelula.x, 0.0)).r;
    float dz = texture2D(uSim, t + vec2(0.0, uCelula.y)).r - texture2D(uSim, t - vec2(0.0, uCelula.y)).r;
    s += vec2(dx, dz) * 2.4;
  }
  return s * uAmp;
}
`;

const APA = /* glsl */ `
uniform sampler2D uFaraStropi;
uniform sampler2D uMasti;
uniform sampler2D uCaustice; // cu cât luminează causticele fiecare loc de pe fund
uniform vec3 uHarta;         // x, z minim și latura pătratului hărții
uniform vec3 uCer;
uniform vec3 uAdanc;

/** Câștigul de lumină într-un loc de pe fund, din harta randată. */
float caustica(vec2 q) {
  // harta se continuă oglindit, ca desenul care alunecă să nu se termine
  vec2 t = 1.0 - abs(mod((q - uHarta.xy) / uHarta.z, 2.0) - 1.0);
  return 0.75 + 0.75 * texture2D(uCaustice, t).r;
}

/**
 * Rețeaua de lumină de pe fund: două copii ale celei randate, care alunecă în
 * direcții diferite și se unduiesc, deci desenul se schimbă continuu. La
 * momentul zero coincid cu harta: aproape desenul din fotografie, nu pixel cu
 * pixel, de aceea scena apare printr-o topire.
 */
float luminaPeFund(vec2 q) {
  float t = uTimp;
  vec2 unduire = uAmp * 0.16 * vec2(sin(q.y * 2.3 + t * 2.1) + sin(q.x * 1.1 - t * 1.3), sin(q.x * 2.0 - t * 1.7) + sin(q.y * 1.4 + t * 1.1));
  float a = caustica(q + unduire + vec2(0.21, -0.34) * t);
  if (uDetaliu < 0.5) return a;
  float b = caustica(q - unduire.yx + vec2(-0.29, -0.17) * t);
  float medie = 0.5 * (a + b);
  // media a două desene are contrast pe jumătate: se compensează pe măsură ce se despart
  float departare = smoothstep(0.0, 1.2, t);
  return 1.0 + (medie - 1.0) * (1.0 + 0.7 * departare);
}

/** Apa văzută în pixelul uv: fundul deplasat de unde, lumina de pe el și cerul prins de valuri. */
vec3 apaVie(vec2 uv, vec3 dir) {
  // apa e numai sub orizont (masca), deci raza coboară mereu
  float distanta = -uCamera.y / min(dir.y, -0.002);
  vec3 p = uCamera + dir * distanta;
  float pas = length(fwidth(p.xz));
  float marunt = 1.0 - smoothstep(0.05, 0.22, pas);
  vec2 s = pantaApei(p.xz, marunt) / (1.0 + pow(distanta / 29.0, 4.0));
  // spre orizont apa e netedă, ca în fotografie
  s *= 1.0 - smoothstep(0.35, 1.4, pas);
  vec2 abatere = inImagine(p + vec3(s.x, 0.0, s.y) * 1.25) - uv;
  // un val dinspre noi ridică și coboară ce se vede prin el și în el
  abatere.y += s.y * 0.035;
  // nu aducem în apă pixeli din piatră sau din bidon
  float apaAcolo = smoothstep(0.55, 0.98, texture2D(uMasti, uv + abatere).r);
  vec3 culoare = texture2D(uFaraStropi, uv + abatere * apaAcolo).rgb;

  vec3 n = normalize(vec3(-s.x, 1.0, -s.y));
  float cos0 = clamp(-dir.y, 0.0, 1.0);
  float cos1 = clamp(dot(n, -dir), 0.0, 1.0);
  // raza frântă până la fund: acolo cade desenul de lumină
  vec3 r = refract(dir, n, 0.75);
  vec2 jos = p.xz + r.xz * (0.7 / max(-r.y, 0.2));
  float prinPrivire = 1.0 - 0.98 * pow(1.0 - cos1, 5.0);
  // în depărtare desenul se pierde, ca în randare
  float cat = prinPrivire * (1.0 - smoothstep(0.25, 0.9, pas)) * (1.0 - smoothstep(8.0, 19.0, length(jos)));
  float castig = 1.0 + (luminaPeFund(jos) - 1.0) * cat;
  culoare *= pow(max(castig, 0.0), 0.4545);

  // o față de val spre noi arată fundul, una dinspre noi prinde cerul
  float lumina = (pow(1.0 - cos1, 5.0) - pow(1.0 - cos0, 5.0)) * 0.98;
  return culoare + (uCer - uAdanc) * clamp(lumina, -0.24, 0.34);
}
`;

/** Filmul unui strop: sus culoarea, jos opacitatea. */
const FILM = /* glsl */ `
/** loc: unde stă în fotografie; parte: cât ocupă culoarea din înălțimea filmului. */
vec4 strop(sampler2D film, vec4 loc, float parte, vec2 uv) {
  vec2 t = (uv - loc.xy) / loc.zw;
  if (t.x <= 0.0 || t.x >= 1.0 || t.y <= 0.0 || t.y >= 1.0) return vec4(0.0);
  float y = clamp(t.y, 0.002, 0.998) * parte;
  float alfa = texture2D(film, vec2(t.x, y + 1.0 - parte)).r;
  return vec4(texture2D(film, vec2(t.x, y)).rgb, smoothstep(0.04, 0.96, alfa));
}
`;

/** Un dreptunghi cât pânza. */
export const VARF_PANZA = /* glsl */ `
varying vec2 vPanza;
void main() {
  vPanza = vec2(position.x * 0.5 + 0.5, 0.5 - position.y * 0.5);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const FRAGMENT_APA = /* glsl */ `
precision highp float;
varying vec2 vPanza;
uniform vec4 uCadru;        // unde stă fotografia în pânză (object-fit: cover)
uniform sampler2D uFoto;
uniform sampler2D uFilm0;
uniform sampler2D uFilm1;
uniform vec4 uLoc0;
uniform vec4 uLoc1;
uniform vec2 uParte;
${UNDE}
${APA}
${FILM}

void main() {
  vec2 uv = (vPanza - uCadru.xy) / uCadru.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
  // R: apă; B: aici fotografia are stropi
  vec3 m = texture2D(uMasti, uv).rgb;
  vec4 stanga = strop(uFilm0, uLoc0, uParte.x, uv);
  vec4 dreapta = strop(uFilm1, uLoc1, uParte.y, uv);
  float alfa = max(max(m.r, m.b), max(stanga.a, dreapta.a));
  if (alfa < 0.004) discard;

  // sub stropi, fondul fără ei; apa e peste tot din placa fără stropi
  vec3 culoare = mix(texture2D(uFoto, uv).rgb, texture2D(uFaraStropi, uv).rgb, m.b);
  if (m.r > 0.0) culoare = mix(culoare, apaVie(uv, directie(uv)), m.r);
  culoare = mix(culoare, stanga.rgb, stanga.a);
  culoare = mix(culoare, dreapta.rgb, dreapta.a);
  gl_FragColor = vec4(culoare * alfa, alfa);
}
`;

/**
 * Câteva picături de condens care alunecă pe bidon: fiecare este o mică
 * lentilă peste fotografie, cu urma udă lăsată în sus.
 */
export const VARF_CONDENS = /* glsl */ `
attribute vec2 colt;
attribute vec4 aLoc;        // centrul (uv), raza (pixeli), opacitatea
attribute float aUrma;      // lungimea urmei, în raze
uniform vec4 uCadru;
uniform vec2 uFotoMarime;
varying vec2 vColt;
varying vec2 vCentru;
varying float vOpacitate;
varying float vUrma;
varying float vRaza;

void main() {
  vec2 c = vec2(colt.x, colt.y > 0.0 ? 1.0 : -1.0 - aUrma) * 1.3;
  vColt = c;
  vCentru = aLoc.xy;
  vRaza = aLoc.z;
  vOpacitate = aLoc.w;
  vUrma = aUrma;
  vec2 uv = aLoc.xy + c * aLoc.z / uFotoMarime;
  vec2 panza = uCadru.xy + uv * uCadru.zw;
  gl_Position = vec4(panza.x * 2.0 - 1.0, 1.0 - panza.y * 2.0, 0.0, 1.0);
}
`;

export const FRAGMENT_CONDENS = /* glsl */ `
precision highp float;
uniform sampler2D uFoto;
uniform vec2 uFotoMarime;
uniform vec3 uCer;
uniform vec3 uAdanc;
varying vec2 vColt;
varying vec2 vCentru;
varying float vOpacitate;
varying float vUrma;
varying float vRaza;

void main() {
  // picătura: puțin alungită în jos
  vec2 p = vec2(vColt.x, vColt.y > 0.0 ? vColt.y / 1.2 : vColt.y);
  float r = length(p);
  vec2 uv = vCentru + vColt * vRaza / uFotoMarime;
  float corp = 1.0 - smoothstep(0.85, 1.05, r);
  // lentila întoarce ce e în spate: se ia din partea opusă
  vec3 culoare = texture2D(uFoto, vCentru - vColt * vRaza * 2.2 / uFotoMarime).rgb;
  // umbra de jos, ca la picăturile din fotografie; sus conturul aproape dispare,
  // altfel picătura pare un cerc desenat
  culoare = mix(culoare, uAdanc, smoothstep(0.45, 0.95, r) * (0.05 + 0.36 * smoothstep(-0.2, 0.9, p.y)));
  culoare = mix(culoare, uCer, 0.4 * smoothstep(0.1, 0.9, p.y) * (1.0 - smoothstep(0.6, 0.95, r)));
  culoare = mix(culoare, vec3(1.0), 0.85 * (1.0 - smoothstep(0.08, 0.3, length(p - vec2(-0.3, -0.38)))));
  float alfa = corp;

  // urma: o peliculă îngustă care strâmbă puțin fondul și prinde lumina pe o muchie
  float sus = -vColt.y;
  if (corp < 1.0 && sus > 0.0 && sus < vUrma) {
    float latime = 0.62 * (1.0 - sus / vUrma);
    float fir = (1.0 - smoothstep(latime * 0.6, latime, abs(vColt.x))) * (1.0 - sus / vUrma);
    vec3 ud = texture2D(uFoto, uv + vec2(-vColt.x * 2.0 * vRaza, 0.0) / uFotoMarime).rgb;
    ud = mix(ud, vec3(1.0), 0.45 * smoothstep(latime * 0.2, latime * 0.7, -vColt.x));
    culoare = mix(ud, culoare, corp);
    alfa = max(corp, fir * 0.85);
  }
  alfa *= vOpacitate;
  if (alfa < 0.01) discard;
  gl_FragColor = vec4(culoare * alfa, alfa);
}
`;

/** Ecuația valurilor pe o grilă: R este înălțimea, G cea de la pasul trecut. */
export const FRAGMENT_SIMULARE = /* glsl */ `
precision highp float;
#define PICATURI 8
varying vec2 vPanza;
uniform sampler2D uStare;
uniform vec4 uDomeniu;
uniform vec2 uCelula;
uniform vec4 uCad[PICATURI];   // x, z, rază, tărie

/** Piatra: undele se întorc de la ea. */
bool piatra(vec2 t) {
  vec2 p = uDomeniu.xy + t * uDomeniu.zw;
  return length((p - vec2(0.05, 0.1)) / vec2(2.45, 1.55)) < 1.0;
}

/** La piatră, vecinul are înălțimea celulei: unda se reflectă. */
float vecin(vec2 t, float aici) {
  return mix(texture2D(uStare, t).r, aici, float(piatra(t)));
}

void main() {
  // pânza are originea sus, textura jos
  vec2 t = vec2(vPanza.x, 1.0 - vPanza.y);
  vec2 aici = texture2D(uStare, t).rg;
  if (piatra(t)) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec2 dx = vec2(uCelula.x, 0.0);
  vec2 dz = vec2(0.0, uCelula.y);
  float suma = vecin(t + dx, aici.r) + vecin(t - dx, aici.r) + vecin(t + dz, aici.r) + vecin(t - dz, aici.r);
  float h = suma * 0.5 - aici.g;
  // se sting în timp și, mai tare, la marginea grilei
  vec2 margine = min(t, 1.0 - t);
  h *= 0.986 * mix(0.9, 1.0, smoothstep(0.0, 0.08, min(margine.x, margine.y)));

  vec2 p = uDomeniu.xy + t * uDomeniu.zw;
  for (int i = 0; i < PICATURI; i++) {
    float d = distance(p, uCad[i].xy) / max(uCad[i].z, 0.001);
    if (d < 1.0) h -= uCad[i].w * (0.5 + 0.5 * cos(d * 3.14159));
  }
  gl_FragColor = vec4(h, aici.r, 0.0, 1.0);
}
`;
