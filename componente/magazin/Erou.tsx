/**
 * Scena de sus. Produsul nu se taie la nicio fereastră:
 * - de la tabletă în sus, imaginea umple secțiunea și pierde numai pe lățime,
 *   cu produsul ținut în dreapta (sub 1280 px decupajul îl împinge și mai spre
 *   margine, ca stânca să nu treacă prin spatele textului; pe ferestre joase, secțiunea cât fereastra); ferestrele foarte late primesc cadrul 4:1, ca
 *   nimic să nu se piardă pe înălțime;
 * - pe telefon, textul stă deasupra, iar cadrul 4:5 se vede întreg sub el;
 * - pe telefon culcat (`culcat:`), cadrul 2:1 ține toată lățimea, cu textul peste cer, ca pe ecran lat.
 * Textul e HTML, nu face parte din imagine. Peste imagine pornește, unde
 * dispozitivul poate, scena vie (componente/3d): apa se mișcă lin în jurul stâncii, sar stropi mici, iar frunzele tremură.
 */
import { getImageProps } from "next/image";
import { PornitorScena } from "@/componente/3d/PornitorScena";
import { fotografii } from "@/componente/grafica/fotografii";
import { Buton } from "@/componente/ui/Buton";

/** Înălțimea secțiunii de la tabletă în sus; aceeași ca în clasa imaginii. */
const INALTIME = "clamp(36rem, 56.25vw, min(56rem, 88svh))";
/** Ferestrele care primesc cadrul 2:1; aceeași condiție ca `md:` plus `culcat:`. */
const LAT = "(width >= 48rem), (width >= 30rem) and (orientation: landscape)";
/** Ferestrele la care secțiunea poate fi mai lată de 2:1. */
const PANORAMIC = "(width >= 112rem), (width >= 48rem) and (min-aspect-ratio: 44/25)";

export function Erou({
  supratitlu,
  titlu,
  text,
  buton,
  legatura,
  alt,
  nivel: Titlu = "h1",
}: {
  supratitlu: string;
  titlu: string;
  text: string;
  buton: { eticheta: string; href: string };
  legatura?: { eticheta: string; href: string };
  alt: string;
  nivel?: "h1" | "h2";
}) {
  // cea mai mare imagine a paginii: se cere prima
  const comun = { alt, quality: 85, loading: "eager", fetchPriority: "high" } as const;
  // imaginea acoperă secțiunea, deci lățimea ei poate depăși fereastra
  const surse = [
    { media: PANORAMIC, ...getImageProps({ ...comun, src: fotografii.erouPanoramic, sizes: `max(100vw, calc(4 * ${INALTIME}))` }).props },
    { media: LAT, ...getImageProps({ ...comun, src: fotografii.erouLat, sizes: `(width >= 48rem) max(100vw, calc(2 * ${INALTIME})), max(100vw, 42rem)` }).props },
  ];
  const { props: inalt } = getImageProps({ ...comun, src: fotografii.erouInalt, sizes: "100vw" });

  return (
    <section aria-labelledby="erou-titlu" data-loc-scena="izvor" className="relative overflow-hidden bg-spuma">
      <div className="relative z-10 md:absolute md:inset-0 culcat:absolute culcat:inset-0">
        {/* de la tabletă în sus textul stă în cer, unde fotografia e luminoasă */}
        {/* --sub-antet: înălțimea antetului așezat peste scenă, altfel zero */}
        <div className="cadru flex flex-col items-start gap-2.5 pt-[calc(1rem+var(--sub-antet,0px))] md:h-full md:gap-5 md:pt-[calc(3rem+var(--sub-antet,0px))] lg:justify-center lg:pt-(--sub-antet,0px) lg:pb-[8%] jos:gap-2 jos:pt-[calc(1rem+var(--sub-antet,0px))] jos:pb-0 culcat:h-full culcat:justify-center culcat:gap-2 culcat:pt-(--sub-antet,0px)">
          <p className="text-sm font-bold tracking-[0.14em] text-ink uppercase">{supratitlu}</p>
          <Titlu id="erou-titlu" className="max-w-[12ch] text-5xl text-balance jos:text-3xl culcat:text-3xl">
            {titlu}
          </Titlu>
          <p className="max-w-md text-base sm:text-lg md:max-w-[20rem] lg:max-w-md jos:text-sm culcat:max-w-[17rem] culcat:text-sm">{text}</p>
          {/* butoane cu fond plin: în spatele lor poate fi apă mai închisă. Unde coloana e
              îngustă stau unul sub altul, la fel de late. */}
          <div className="flex flex-wrap items-center gap-3 md:w-fit md:flex-col md:items-stretch md:pt-2 lg:w-auto lg:flex-row lg:items-center jos:w-auto jos:flex-row jos:items-center culcat:w-fit culcat:flex-col culcat:items-stretch culcat:gap-2">
            <Buton href={buton.href} varianta="cumpara" className="px-5! sm:px-8!">
              {buton.eticheta}
            </Buton>
            {legatura && (
              <Buton href={legatura.href} varianta="secundar" className="px-5! sm:px-8!">
                {legatura.eticheta}
              </Buton>
            )}
          </div>
        </div>
      </div>

      {/* pe telefon cerul imaginii urcă sub text și se pierde în fond; inelul din jurul bidonului începe la 19% din
          lățime sub marginea de sus a cadrului, deci sub butoane rămâne loc */}
      <div className="relative -mt-[14vw] md:mt-0 tableta:pt-32 culcat:mt-0">
        <picture>
          {surse.map((sursa) => (
            <source key={sursa.media} media={sursa.media} srcSet={sursa.srcSet} sizes={sursa.sizes} width={sursa.width} height={sursa.height} />
          ))}
          <img
            {...inalt}
            alt={alt}
            className="block aspect-4/5 w-full object-cover md:aspect-auto md:h-[clamp(36rem,56.25vw,min(56rem,88svh))] md:object-[55%_50%] lg:max-xl:object-[30%_50%] xl:object-[68%_50%] jos:h-[max(20rem,100svh)] tableta:h-112 culcat:aspect-auto culcat:h-[max(21rem,50vw)] culcat:object-[68%_50%]"
          />
        </picture>
        <PornitorScena peisaj="erou" permiteForta={process.env.MEDIU !== "productie"} />
        {/* ceață ușoară sub text, ca munții și apa să nu-l încurce */}
        <div aria-hidden className="absolute inset-y-0 left-0 hidden w-[62%] bg-linear-to-r from-spuma via-spuma/70 to-transparent md:block culcat:block" />
        {/* pe tabletă fotografia stă jos, mai mică; cerul ei se pierde în fond */}
        <div aria-hidden className="absolute inset-x-0 top-32 hidden h-24 bg-linear-to-b from-spuma to-transparent tableta:block" />
        <div aria-hidden className="absolute inset-x-0 top-0 h-[18%] bg-linear-to-b from-spuma to-transparent md:hidden culcat:hidden" />
      </div>
    </section>
  );
}
