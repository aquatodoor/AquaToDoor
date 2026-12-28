/**
 * Fonturile site-ului (docs/design.md). next/font le descarcă la build și le
 * servește de pe domeniul propriu. `subsets` stabilește ce se preîncarcă;
 * chirilica are reguli @font-face proprii și se descarcă numai dacă apare.
 */
import { Literata, Manrope } from "next/font/google";

/**
 * Titluri. Fără axa `opsz`: ar dubla fișierele preîncărcate (cu ~105 KB).
 * Finețea de la mărimile mari vine din greutatea 400 (app/globals.css).
 */
const literata = Literata({
  subsets: ["latin", "latin-ext"],
  variable: "--font-literata",
  display: "swap",
});

/** Text și interfață. */
const manrope = Manrope({
  subsets: ["latin", "latin-ext"],
  variable: "--font-manrope",
  display: "swap",
});

/** Se pune pe <html>. */
export const claseFonturi = `${literata.variable} ${manrope.variable}`;
