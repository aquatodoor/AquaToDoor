import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { ro } from "@/dictionare/ro";
import { amprentaTema, hex } from "@/lib/culoare";
import { numeSite } from "@/lib/seo/nume";

export default function manifest(): MetadataRoute.Manifest {
  const v = amprentaTema();
  return {
    name: numeSite(),
    short_name: numeSite(),
    description: ro.seo.pagini.acasa.descriere,
    lang: site.limbi.implicita,
    start_url: "/",
    display: "standalone",
    background_color: hex("fundal"),
    theme_color: hex("primary"),
    icons: [
      { src: `/icon?v=${v}`, sizes: "512x512", type: "image/png" },
      { src: `/pictograma-192.png?v=${v}`, sizes: "192x192", type: "image/png" },
      { src: `/pictograma-maskable.png?v=${v}`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
