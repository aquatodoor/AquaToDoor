import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { problemeMediu } from "../lib/mediu";
import { envTest } from "./mediu-test";

const corect = {
  DATABASE_URL: "mongodb://127.0.0.1:27117/apa",
  MEDIU: "local",
  SECRET_AUTH: "a".repeat(32),
  SECRET_INTERN: "b".repeat(32),
};

test("un mediu complet nu are probleme", () => {
  expect(problemeMediu(corect)).toEqual([]);
});

test("lipsurile sunt raportate toate odată", () => {
  expect(problemeMediu({})).toEqual([
    "DATABASE_URL lipsește",
    "MEDIU lipsește",
    "SECRET_AUTH lipsește",
    "SECRET_INTERN lipsește",
  ]);
});

test("valorile greșite sunt respinse", () => {
  const probleme = problemeMediu({
    ...corect,
    MEDIU: "prod",
    DATABASE_URL: "postgres://x",
    SECRET_AUTH: "scurt",
  });
  expect(probleme).toHaveLength(3);
});

test("producția cere serviciile externe și secrete proprii", () => {
  const probleme = problemeMediu({
    ...corect,
    MEDIU: "productie",
    SECRET_AUTH: "exemplu-secret-pentru-sesiuni-local-0001",
  });
  expect(probleme).toContain("R2_BUCKET lipsește");
  expect(probleme).toContain("RESEND_API_KEY lipsește");
  expect(probleme).toContain("SECRET_AUTH are valoarea de exemplu");
});

test(".env.example este valid local", () => {
  const variabile = Object.fromEntries(
    readFileSync(".env.example", "utf8")
      .split(/\r?\n/)
      .flatMap((linie) => {
        const potrivire = linie.match(/^([A-Z0-9_]+)="(.*)"$/);
        return potrivire ? [[potrivire[1], potrivire[2]]] : [];
      }),
  );
  expect(problemeMediu(variabile)).toEqual([]);
});

test("check:launch eșuează cât timp lipsesc date", () => {
  // verifică baza de test, nu pe cea de lucru
  const rulare = spawnSync(process.execPath, ["scripts/check-launch.mts"], {
    encoding: "utf8",
    env: { ...process.env, ...envTest },
  });
  expect(rulare.status).toBe(1);
  expect(rulare.stderr).toContain("site.juridic.idno");
  // datele de test se caută în baza de date, în fiecare colecție care le poate avea
  for (const model of ["Produs", "Oferta", "ZonaLivrare", "Articol", "User"]) {
    expect(rulare.stderr).toMatch(new RegExp(`- ${model}: [0-9]+`));
  }
  // și ce rămâne de probă dacă marcajul `esteTest` e scos de mână
  expect(rulare.stderr).toContain("folosește o poză de probă");
  expect(rulare.stderr).toContain("cod de produs de probă");
  expect(rulare.stderr).toContain("Texte legale neconfirmate");
});
