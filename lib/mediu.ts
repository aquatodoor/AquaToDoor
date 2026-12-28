/**
 * Validarea variabilelor de mediu (docs/arhitectura.md, secțiunea 11).
 * Este apelată din next.config.ts, deci `dev`, `build` și `start` se opresc
 * imediat, cu lista completă a problemelor.
 */
export const medii = ["local", "test", "productie"] as const;
export type Mediu = (typeof medii)[number];

type Variabile = Record<string, string | undefined>;

const obligatorii = ["DATABASE_URL", "MEDIU", "SECRET_AUTH", "SECRET_INTERN"];
const obligatoriiInProductie = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET",
  "R2_URL_PUBLIC",
  "RESEND_API_KEY",
  "EMAIL_EXPEDITOR",
];
const secrete = ["SECRET_AUTH", "SECRET_INTERN"];
const LUNGIME_MINIMA_SECRET = 32;
/** Valorile din .env.example încep așa și nu sunt acceptate în producție. */
const PREFIX_EXEMPLU = "exemplu-";

export function esteMediu(valoare: string | undefined): valoare is Mediu {
  return (medii as readonly string[]).includes(valoare ?? "");
}

export function problemeMediu(variabile: Variabile): string[] {
  const probleme: string[] = [];
  const productie = variabile.MEDIU === "productie";
  const cerute = productie ? [...obligatorii, ...obligatoriiInProductie] : obligatorii;

  for (const nume of cerute) {
    if (!variabile[nume]?.trim()) probleme.push(`${nume} lipsește`);
  }

  const { MEDIU, DATABASE_URL } = variabile;
  if (MEDIU && !esteMediu(MEDIU)) {
    probleme.push(`MEDIU trebuie să fie ${medii.join(", ")}`);
  }
  if (DATABASE_URL && !/^mongodb(\+srv)?:\/\//.test(DATABASE_URL)) {
    probleme.push("DATABASE_URL trebuie să înceapă cu mongodb:// sau mongodb+srv://");
  }
  for (const nume of secrete) {
    const valoare = variabile[nume];
    if (!valoare) continue;
    if (valoare.length < LUNGIME_MINIMA_SECRET) {
      probleme.push(`${nume} trebuie să aibă cel puțin ${LUNGIME_MINIMA_SECRET} de caractere`);
    }
    if (productie && valoare.startsWith(PREFIX_EXEMPLU)) {
      probleme.push(`${nume} are valoarea de exemplu`);
    }
  }

  return probleme;
}

export function verificaMediu(variabile: Variabile = process.env): void {
  const probleme = problemeMediu(variabile);
  if (probleme.length === 0) return;

  throw new Error(
    [
      "Variabile de mediu incorecte:",
      ...probleme.map((problema) => `  - ${problema}`),
      "Local: copiază .env.example în .env.local.",
    ].join("\n"),
  );
}
