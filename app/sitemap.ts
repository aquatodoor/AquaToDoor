import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { intrariSitemap } from "@/lib/date/sitemap";
import { alternativeLimbi } from "@/lib/seo/limbi";

/** Aceeași formă ca în canonical: prima pagină fără slash final. */
const absolut = (cale: string) => `https://${site.domeniu.principal}${cale === "/" ? "" : cale}`;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return (await intrariSitemap()).map(({ cale, modificat, imagini, ru }) => {
    const limbi = alternativeLimbi(cale, { ru });
    return {
      url: absolut(cale),
      ...(modificat ? { lastModified: modificat } : {}),
      ...(imagini.length ? { images: imagini.map(absolut) } : {}),
      ...(limbi
        ? { alternates: { languages: Object.fromEntries(Object.entries(limbi).map(([cod, a]) => [cod, absolut(a)])) } }
        : {}),
    };
  });
}
