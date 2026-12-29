/**
 * Banner: o fotografie lată cu loc liber în stânga, în care stă textul HTML.
 * Pe telefon fotografia stă deasupra, iar textul dedesubt. Textul nu se
 * desenează niciodată în imagine.
 */
import { Buton } from "@/componente/ui/Buton";
import { cx } from "@/lib/cx";

export function Banner({
  titlu,
  text,
  buton,
  imagine,
  nivel: Titlu = "h2",
  compact = false,
}: {
  titlu: string;
  text?: string;
  buton: { eticheta: string; href: string };
  /** Fotografie lată, cu produsele în dreapta. */
  imagine: React.ReactNode;
  nivel?: "h2" | "h3";
  /** Deasupra unei liste: scund, ca produsele să rămână aproape. */
  compact?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-panou bg-spuma">
      {/* sub lg fondul fotografiei se topește în cel al bannerului */}
      <div
        className={cx(
          "relative after:absolute after:inset-x-0 after:bottom-0 after:h-1/4 after:bg-linear-to-b after:from-transparent after:to-spuma lg:absolute lg:inset-0 lg:aspect-auto lg:after:hidden [&>img]:size-full [&>img]:object-cover [&>img]:object-[100%_75%] lg:[&>img]:object-[100%_40%]",
          // scund, fotografia ar pierde capacele pe toată lățimea: stă numai în dreapta
          compact ? "aspect-2/1 sm:aspect-3/1 lg:left-[40%] lg:mask-l-from-75%" : "aspect-4/3 sm:aspect-3/2",
        )}
      >
        {imagine}
      </div>
      {/* ceață ușoară sub text, ca peisajul să nu-l încurce */}
      {!compact && <div aria-hidden className="absolute inset-y-0 left-0 hidden w-[58%] bg-linear-to-r from-spuma via-spuma/70 to-transparent lg:block" />}
      <div
        className={cx(
          "relative space-y-4 p-6 lg:flex lg:max-w-[46%] lg:flex-col lg:items-start lg:justify-center",
          compact ? "lg:min-h-72 lg:p-8" : "md:p-12 lg:min-h-112",
        )}
      >
        <Titlu className={compact ? "text-2xl" : "text-3xl"}>{titlu}</Titlu>
        {text && <p className="max-w-sm text-lg">{text}</p>}
        <div className="pt-2">
          <Buton href={buton.href} varianta="cumpara" marime={compact ? "mediu" : "mare"} iconitaDupa="sageata">
            {buton.eticheta}
          </Buton>
        </div>
      </div>
    </div>
  );
}
