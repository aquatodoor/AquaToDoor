/**
 * Ce are de aflat Proxy din baza de date, unde `use cache` nu merge
 * (docs/arhitectura.md, secțiunea 3.4): destinația unei adrese vechi și, la
 * cerere, dacă o adresă cu slug are pagină. Nimic altceva nu se întoarce.
 */
import { existaPagina } from "@/lib/date/exista";
import { getRedirect } from "@/lib/date/redirecturi";

export async function GET(cerere: Request) {
  const parametri = new URL(cerere.url).searchParams;
  const cale = parametri.get("cale") ?? "";
  const valida = cale.startsWith("/") && cale.length <= 200;
  return Response.json(
    {
      catre: valida ? await getRedirect(cale) : null,
      ...(valida && parametri.has("pagina") ? { exista: await existaPagina(cale, parametri.get("limba") === "ru" ? "ru" : "ro") } : {}),
    },
    { headers: { "cache-control": "no-store", "x-robots-tag": "noindex" } },
  );
}
