export const VARFURI = `#version 300 es
in vec2 p; out vec2 vLoc;
void main() { vLoc = vec2(p.x, 1.0 - p.y); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;

const ZGOMOT = `float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float zg(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
}
`;

/** Coordonatele au originea sus, ca în imagine. Harta: r = aproape, g = frunziș, b = apă. */
export const PUNCTE = `#version 300 es
precision highp float;
in vec2 vLoc; out vec4 culoare;
uniform sampler2D foto, harta, film;
uniform vec4 asezare, locFilm;
uniform vec2 privire;
uniform float timp, crestere, raport, adancime, fund, vant, nori, unde, areFilm;

${ZGOMOT}float nor(vec2 p) { return zg(p) * 0.6 + zg(p * 2.1 + 7.0) * 0.4; }

void main() {
  // puțin mai aproape decât fotografia, ca marginea să nu intre în cadru când se mișcă privirea
  vec2 uv = (vLoc - asezare.xy) / asezare.zw;
  uv = (uv - 0.5) / (1.0 + adancime * 1.3 * crestere) + 0.5;

  // adâncime: caută punctul din fotografie care ajunge aici după mișcarea camerei
  vec2 pas = privire * adancime * crestere * vec2(1.0, raport);
  vec2 q = uv;
  for (int i = 0; i < 4; i++) q = uv + pas * (max(texture(harta, q).r, fund) - 0.42);
  vec3 m = texture(harta, q).rgb;

  // vântul: rafale care trec prin frunziș
  float rafala = 0.35 + 0.65 * zg(vec2(q.x * 3.0 - timp * 0.45, q.y * 2.0));
  float faza = zg(q * vec2(34.0, 22.0)) * 6.28;
  q += m.g * vant * crestere * rafala * vec2(sin(timp * 1.7 + faza), 0.4 * sin(timp * 2.3 + faza * 1.7)) * 0.0011 * (0.35 + m.r);

  // lacul: unde turtite de perspectivă, care tulbură oglindirea
  if (unde > 0.0) {
    vec2 s = vec2(q.x * raport, 1.0) / (1.06 - m.r) * vec2(9.0, 0.0) + vec2(0.0, 34.0 / (1.06 - m.r));
    float u1 = zg(s + vec2(timp * 0.25, timp * 0.9)) - 0.5, u2 = zg(s * 2.3 + vec2(-timp * 0.4, timp * 1.3)) - 0.5;
    q += m.b * unde * crestere * vec2(u2 * 0.0025, (u1 + u2 * 0.6) * 0.0065);
  }

  vec3 c = texture(foto, q).rgb;
  if (areFilm > 0.0) {
    vec2 f = (q - locFilm.xy) / locFilm.zw;
    vec2 marg = smoothstep(vec2(0.0), vec2(0.03), f) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - f);
    c = mix(c, texture(film, f).rgb, m.b * marg.x * marg.y * areFilm);
  }

  // umbrele norilor trec peste munte și pajiște, nu peste cer
  if (nori > 0.0) {
    float departe = 1.0 / (0.12 + m.r);
    float umbra = smoothstep(0.42, 0.75, nor(vec2((q.x - 0.5) * departe * 0.55 - timp * 0.05, departe * 0.5 + timp * 0.012)));
    c *= 1.0 - nori * crestere * umbra * smoothstep(0.015, 0.05, m.r) * (1.0 - 0.6 * m.b);
  }
  culoare = vec4(c, 1.0);
}`;

/**
 * Apa de deasupra subsolului. Rețeaua de lumină de pe fund e cea din fotografie:
 * se desparte de fond (o treaptă încețoșată a texturii) și curge pe planul apei,
 * în două rânduri care se topesc unul în altul, ca drumul să nu aibă capăt. Undele
 * se strâng spre orizont, care în fotografie e la 0,245 din înălțime.
 */
export const APA = `#version 300 es
precision highp float;
in vec2 vLoc; out vec4 culoare;
uniform sampler2D foto;
uniform vec4 asezare;
uniform float timp, crestere, raport;

${ZGOMOT}
const float ORIZONT = 0.245, DURATA = 9.0;

vec2 peApa(vec2 q) { float z = 0.35 / max(q.y - ORIZONT, 0.03); return vec2((q.x - 0.5) * raport, 1.0) * z; }
// în stânga marginii fotografia se oglindește
vec2 inFoto(vec2 a) { return vec2(abs(a.x / a.y / raport + 0.5), min(ORIZONT + 0.35 / a.y, 0.995)); }
vec3 fond(vec2 q) { return textureLod(foto, q, 5.0).rgb; }
vec3 lumina(vec2 q) { return texture(foto, q).rgb - fond(q); }

void main() {
  vec2 q = (vLoc - asezare.xy) / asezare.zw;
  vec2 apa = peApa(q);
  float t = timp;
  vec2 mari = apa * vec2(2.2, 3.4) + vec2(t * 0.1, t * 0.3), mici = apa * vec2(6.0, 9.0) + vec2(-t * 0.24, t * 0.5);
  vec2 panta = vec2(zg(mari) + 0.45 * zg(mici), zg(mari + 31.0) + 0.45 * zg(mici + 17.0)) - 0.725;
  vec2 unda = apa + crestere * (panta * vec2(0.055, 0.075) - vec2(0.03, 0.0));

  float a = fract(t / DURATA + 0.5), b = fract(t / DURATA);
  // numai spre stânga: în dreapta fâșiei, în fotografie, sunt stropii și piatra
  vec2 drum = vec2(-0.14, 0.05) * crestere;
  float cat = abs(2.0 * a - 1.0);
  vec3 plimbata = mix(lumina(inFoto(unda + drum * (a + 0.1))), lumina(inFoto(unda + drum * (b + 0.35))), cat);
  // la mijlocul topirii două desene diferite se sting unul pe altul
  plimbata *= 1.0 + 0.45 * crestere * (1.0 - abs(2.0 * cat - 1.0));

  vec3 c = fond(inFoto(unda)) + plimbata;
  c *= 1.0 + crestere * panta.y * 0.22;
  culoare = vec4(c, 1.0);
}`;
