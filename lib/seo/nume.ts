import { DE_COMPLETAT, site } from "@/config/site";
import { titlu as limite } from "@/lib/seo/text";

/** Până e completat brandul, numele site-ului este domeniul. */
export const numeSite = () => (site.brand.nume === DE_COMPLETAT ? site.domeniu.principal : site.brand.nume);

/** Brandul se adaugă la titlu numai când există și încape. */
export function cuBrand(titlu: string) {
  const brand = site.brand.nume;
  if (brand === DE_COMPLETAT || titlu.includes(brand)) return titlu;
  const lung = `${titlu} | ${brand}`;
  return lung.length <= limite.maxim ? lung : titlu;
}
