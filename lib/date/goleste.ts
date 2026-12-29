/** Golirea cache-ului după o scriere făcută dintr-o acțiune de server. */
import { revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";

/** Cât poate dura randarea unei pagini începute înainte de scriere. */
const RANDARE_IN_CURS_MS = 3000;

/**
 * Următoarea cerere vede datele noi, fără redeploy. Se golește de două ori:
 * Next.js notează pagina cu ora la care a terminat-o, nu cu ora la care a citit
 * datele. O pagină pe care tocmai o randa un vizitator ar rămâne altfel veche.
 */
export function goleste(etichete: Iterable<string>) {
  const unice = [...new Set(etichete)];
  for (const eticheta of unice) updateTag(eticheta);
  after(async () => {
    await new Promise((gata) => setTimeout(gata, RANDARE_IN_CURS_MS));
    for (const eticheta of unice) revalidateTag(eticheta, { expire: 0 });
  });
}
