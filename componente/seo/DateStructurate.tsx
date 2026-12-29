import { limbaCurenta } from "@/lib/limba-curenta";
import { absolut, serializeaza, type Nod } from "@/lib/seo/date-structurate";
import { localizeaza } from "@/lib/seo/limbi";

/** Adresele de pagini din date structurate, în limba paginii. */
function inLimba(valoare: unknown, limba: string): unknown {
  if (Array.isArray(valoare)) return valoare.map((v) => inLimba(v, limba));
  if (typeof valoare !== "object" || valoare === null) return valoare;
  const principal = absolut("/");
  return Object.fromEntries(
    Object.entries(valoare).map(([cheie, v]) => [
      cheie,
      ["url", "item", "merchantReturnLink"].includes(cheie) && typeof v === "string" && (v === principal || v.startsWith(`${principal}/`))
        ? absolut(localizeaza(v.slice(principal.length) || "/", limba))
        : inLimba(v, limba),
    ]),
  );
}

/** Un bloc JSON-LD (ghidul Next.js „JSON-LD”). Nu pune nimic fără noduri. */
export async function DateStructurate({ noduri }: { noduri: (Nod | null | undefined)[] }) {
  const limba = await limbaCurenta();
  const json = serializeaza(limba === "ro" ? noduri : (inLimba(noduri, limba) as typeof noduri));
  return json ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} /> : null;
}
