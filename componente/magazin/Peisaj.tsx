/**
 * O secțiune cu un peisaj randat (munte, izvor, lac), care prinde viață unde
 * dispozitivul poate (componente/3d/peisaj). Textul e HTML.
 * - `plin`: pe toată lățimea ferestrei; pe ecran lat textul stă în cerul
 *   imaginii, care sus se pierde în fondul paginii.
 * - `sub`: tot pe toată lățimea, dar cu textul centrat deasupra imaginii, pentru
 *   peisajele care au brazi sau stânci în colțul din stânga sus.
 * - `alaturi`: imaginea într-un panou, lângă text.
 * - `panou`: în lățimea conținutului, pentru paginile care au deja `cadru`; pe
 *   ecran lat textul stă în stânga și imaginea se pierde spre el.
 */
import { getImageProps, type StaticImageData } from "next/image";
import { PornitorScena } from "@/componente/3d/PornitorScena";
import type { NumePeisaj } from "@/componente/3d/peisaj/peisaje";
import { Buton } from "@/componente/ui/Buton";
import { cx } from "@/lib/cx";
import izvorInalt from "@/resurse/peisaje/izvor-inalt.webp";
import izvorLat from "@/resurse/peisaje/izvor-lat.webp";
import lacInalt from "@/resurse/peisaje/lac-inalt.webp";
import lacLat from "@/resurse/peisaje/lac-lat.webp";
import valeInalt from "@/resurse/peisaje/vale-inalt.webp";
import valeLat from "@/resurse/peisaje/vale-lat.webp";

const imagini: Record<NumePeisaj, { lat: StaticImageData; inalt: StaticImageData }> = {
  vale: { lat: valeLat, inalt: valeInalt },
  izvor: { lat: izvorLat, inalt: izvorInalt },
  lac: { lat: lacLat, inalt: lacInalt },
};
/** Aceeași condiție ca `md:` plus `culcat:`. */
const LAT = "(width >= 48rem), (width >= 30rem) and (orientation: landscape)";

type Actiune = { eticheta: string; href: string };

export function Peisaj({
  peisaj,
  titlu,
  text,
  alt,
  buton,
  legatura,
  asezare = "plin",
  className,
}: {
  peisaj: NumePeisaj;
  titlu: string;
  text: string;
  alt: string;
  buton: Actiune;
  legatura?: Actiune;
  asezare?: "plin" | "sub" | "alaturi" | "panou";
  className?: string;
}) {
  const id = `peisaj-${peisaj}`;
  const alaturi = asezare === "alaturi";
  const sub = asezare === "sub";
  const panou = asezare === "panou";
  const intreg = sub || asezare === "plin";
  const comun = { alt, quality: 75, loading: "lazy" } as const;
  const { props: lat } = getImageProps({
    ...comun,
    src: imagini[peisaj].lat,
    sizes: alaturi ? "(width >= 80rem) 46rem, (width >= 64rem) 57vw, 92vw" : panou ? "(width >= 80rem) 58rem, 70vw" : "max(100vw, 72rem)",
  });
  const { props: inalt } = getImageProps({ ...comun, src: imagini[peisaj].inalt, sizes: intreg ? "100vw" : "92vw" });

  const fotografie = (
    <>
      <picture>
        <source media={LAT} srcSet={lat.srcSet} sizes={lat.sizes} width={lat.width} height={lat.height} />
        <img
          {...inalt}
          alt={alt}
          className={cx(
            "block aspect-4/5 w-full object-cover culcat:aspect-2/1",
            alaturi && "md:aspect-3/2",
            panou && "md:aspect-3/2 lg:aspect-2/1 lg:object-[50%_70%]",
            intreg && "md:aspect-auto md:h-[clamp(34rem,50vw,min(60rem,94svh))] md:object-[50%_60%]",
          )}
        />
      </picture>
      <PornitorScena peisaj={peisaj} permiteForta={process.env.MEDIU !== "productie"} />
    </>
  );
  const continut = (
    <>
      <h2 id={id} className={cx("max-w-[16ch] text-3xl text-balance", sub && "md:max-w-none")}>
        {titlu}
      </h2>
      <p className={cx("mt-2 max-w-md text-lg text-pretty lg:mt-4", sub && "md:mx-auto md:max-w-xl")}>{text}</p>
      <div className={cx("mt-5 flex flex-wrap gap-3 lg:mt-6", sub && "md:justify-center")}>
        <Buton href={buton.href} varianta="cumpara" iconitaDupa="sageata">
          {buton.eticheta}
        </Buton>
        {legatura && (
          <Buton href={legatura.href} varianta="secundar">
            {legatura.eticheta}
          </Buton>
        )}
      </div>
    </>
  );

  if (alaturi) {
    return (
      <section aria-labelledby={id} data-peisaj={peisaj} className={cx("cadru grila items-center gap-y-8 py-12 lg:py-24", className)}>
        <div className="relative order-2 col-span-12 overflow-hidden rounded-panou bg-spuma lg:col-span-7">{fotografie}</div>
        <div className="order-1 col-span-12 lg:order-3 lg:col-span-5 lg:pl-6">{continut}</div>
      </section>
    );
  }
  return (
    <section
      aria-labelledby={id}
      data-peisaj={peisaj}
      data-lat
      className={cx("relative overflow-hidden", panou && "rounded-panou bg-spuma md:flex md:items-center", className)}
    >
      {/* textul stă deasupra și cerul imaginii urcă sub el; la `plin`, pe ecran lat, stă chiar în cer */}
      <div
        className={cx(
          "relative z-10",
          asezare === "plin" && "xl:absolute xl:inset-x-0 xl:top-0",
          sub && "md:text-center",
          intreg ? "cadru pt-10 md:pt-[clamp(2.5rem,6vw,6rem)]" : "p-6 md:w-[42%] md:flex-none md:py-10 md:pr-0 lg:pl-10",
        )}
      >
        {continut}
      </div>
      <div className={cx(
          "relative -mt-[22vw]",
          panou ? "max-md:mask-t-from-75% md:-ml-[12%] md:mt-0 md:flex-1 md:mask-l-from-65%" : "mask-t-from-75%",
          intreg && "md:-mt-[8vw] culcat:-mt-[8vw]",
          asezare === "plin" && "xl:mt-0 xl:mask-t-from-82%",
        )}>
        {fotografie}
      </div>
    </section>
  );
}
