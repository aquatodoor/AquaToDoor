import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { intrariSitemap } from "@/lib/date/sitemap";
import { alternativeLimbi } from "@/lib/seo/limbi";

/** Aceeași formă ca în canonical: prima pagină fără slash final. */
const absolut = (cale: string) => `https://${site.domeniu.principal}${cale === "/" ? "" : cale}`;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return (await intrariSitemap()).flatMap(({ cale, modificat, imagini, ru }) => {
    const limbi = alternativeLimbi(cale, { ru });
    // fiecare limbă are rândul ei, cu aceleași alternative
    const adrese = limbi ? [cale, limbi.ru] : [cale];
    return adrese.map((adresa) => ({
      url: absolut(adresa),
      ...(modificat ? { lastModified: modificat } : {}),
      ...(imagini.length ? { images: imagini.map(absolut) } : {}),
      ...(limbi
        ? { alternates: { languages: Object.fromEntries(Object.entries(limbi).map(([cod, a]) => [cod, absolut(a)])) } }
        : {}),
    }));
  });
}
