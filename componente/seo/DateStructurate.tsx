import { serializeaza, type Nod } from "@/lib/seo/date-structurate";

/** Un bloc JSON-LD (ghidul Next.js „JSON-LD”). Nu pune nimic fără noduri. */
export function DateStructurate({ noduri }: { noduri: (Nod | null | undefined)[] }) {
  const json = serializeaza(noduri);
  return json ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} /> : null;
}
