import { amprentaTema, variabileCss } from "@/lib/culoare";

/**
 * Scrie culorile din config/theme.ts ca variabile CSS în `:root`. Se pune în
 * fiecare layout rădăcină și în global-not-found; React o ridică în `<head>`.
 */
export function StilTema() {
  return (
    <style href={`tema-${amprentaTema()}`} precedence="high">
      {variabileCss()}
    </style>
  );
}
