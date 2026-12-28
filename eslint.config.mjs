import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Tot accesul la date trece prin lib/date (docs/arhitectura.md, secțiunea 2).
  // Scripturile și testele lucrează direct cu baza, în afara aplicației.
  {
    ignores: ["lib/date/**", "scripts/**", "teste/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "@prisma/client", message: "Folosește funcțiile din lib/date." }] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // date locale, capturi și rezultate de test
    ".date-locale/**",
    ".verificare/**",
    "test-results/**",
    "playwright-report/**",
  ]),
]);

export default eslintConfig;
