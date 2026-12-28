/**
 * Încărcarea fișierelor din panou (docs/arhitectura.md, secțiunea 9). Este o
 * rută, nu o acțiune de server, limitată implicit la 1 MB. Proxy nu trece peste
 * ea, ca să nu taie corpul cererii.
 */
import { cere2fa, utilizatorCurent } from "@/lib/auth/sesiune";
import { are, drept } from "@/lib/roluri";
import { dosareStocare, FisierRespins, MARIME_MAXIMA, salveazaDocument, salveazaImagine, type DosarStocare } from "@/lib/stocare";
import { urlFisier } from "@/lib/stocare/url";

const raspunde = (status: number, corp: object) =>
  Response.json(corp, { status, headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } });

/** Cererea trebuie să vină din panou, nu dintr-un alt site. */
function dinAcelasiSite(cerere: Request) {
  const origine = cerere.headers.get("origin");
  const gazda = cerere.headers.get("x-forwarded-host") ?? cerere.headers.get("host");
  return Boolean(origine && URL.canParse(origine) && new URL(origine).host === gazda);
}

export async function POST(cerere: Request) {
  const utilizator = await utilizatorCurent();
  if (!utilizator) return raspunde(401, { eroare: "autentificare" });
  if (!dinAcelasiSite(cerere) || cere2fa(utilizator) || !are(utilizator.rol, drept.texte)) {
    return raspunde(403, { eroare: "drept" });
  }
  // câteva sute de octeți în plus sunt ale formularului
  if (Number(cerere.headers.get("content-length") ?? 0) > MARIME_MAXIMA + 4096) {
    return raspunde(413, { eroare: "mare" });
  }

  const formular = await cerere.formData().catch(() => null);
  const fisier = formular?.get("fisier");
  const dosar = String(formular?.get("dosar") ?? "") as DosarStocare;
  if (!(fisier instanceof File) || !dosareStocare.includes(dosar)) return raspunde(400, { eroare: "tip" });

  try {
    const continut = Buffer.from(await fisier.arrayBuffer());
    const rezultat =
      dosar === "documente" ? await salveazaDocument(continut, fisier.name) : await salveazaImagine(continut, dosar, fisier.name);
    return raspunde(200, { ...rezultat, url: urlFisier(rezultat.cheie) });
  } catch (eroare) {
    if (eroare instanceof FisierRespins) return raspunde(eroare.cod === "mare" ? 413 : 415, { eroare: eroare.cod });
    throw eroare;
  }
}
