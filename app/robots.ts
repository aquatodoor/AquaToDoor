import type { MetadataRoute } from "next";
import { rute } from "@/config/rute";
import { site } from "@/config/site";
import { caleInLimba } from "@/lib/seo/limbi";

/**
 * Coșul, comanda (cu confirmarea), panoul, rutele interne și previzualizările.
 * CSS, JavaScript și imaginile (/_next, /media, /og) rămân accesibile. Mediile
 * de test se scot din index cu antetul X-Robots-Tag (proxy.ts), nu de aici:
 * un robot blocat nu ar mai citi `noindex`.
 */
export default function robots(): MetadataRoute.Robots {
  const cumparare = site.limbi.active.flatMap((limba) => [rute.cos.cale, rute.comanda.cale].map((cale) => caleInLimba(cale, limba)));
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...cumparare, "/panou", "/api/", rute.designSystem.cale] },
    sitemap: `https://${site.domeniu.principal}/sitemap.xml`,
  };
}
