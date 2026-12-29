/** Bannerul din panou: fotografie de ecran lat și de telefon, textul în HTML. */
import { getImageProps } from "next/image";
import { Banner } from "@/componente/magazin/Banner";
import { PanaLa } from "@/componente/oferte/PanaLa";
import type { Dictionar } from "@/dictionare/ro";
import type { bannerActiv } from "@/lib/date/bannere";
import { urlFisier } from "@/lib/stocare/url";

export function BannerPrincipal({
  banner,
  dict,
  compact = false,
}: {
  banner: NonNullable<Awaited<ReturnType<typeof bannerActiv>>>;
  dict: Dictionar;
  /** Deasupra unei liste de produse, unde `cadru` e deja pus. */
  compact?: boolean;
}) {
  const props = (i: typeof banner.imagineDesktop) =>
    getImageProps({ src: urlFisier(i.cheie), width: i.latime, height: i.inaltime, alt: i.alt, sizes: "(width >= 80rem) 74rem, 100vw" }).props;
  const lat = props(banner.imagineDesktop);
  const mobil = props(banner.imagineMobil);

  return (
    <PanaLa moment={banner.expiraLa}>
      <section data-banner className={compact ? undefined : "cadru pt-10 lg:pt-20"}>
        <Banner
          compact={compact}
          titlu={banner.titlu}
          text={banner.text ?? undefined}
          buton={{ eticheta: banner.buton, href: banner.catre }}
          imagine={
            <picture className="contents">
              <source media="(width >= 64rem)" srcSet={lat.srcSet} sizes={lat.sizes} width={lat.width} height={lat.height} />
              <img {...mobil} alt={banner.imagineMobil.alt} className="size-full object-cover object-[100%_75%] lg:object-[100%_40%]" />
            </picture>
          }
        />
        {banner.esteTest && <p className="mt-2 text-xs text-avertizare">{dict.comun.ofertaDeTest}</p>}
      </section>
    </PanaLa>
  );
}
