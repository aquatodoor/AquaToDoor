/**
 * Capul paginilor de blog: firimiturile, titlul și introducerea în lumina de sub
 * apă, iar de la tabletă în sus o randare în dreapta.
 */
import Image, { type StaticImageData } from "next/image";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { cx } from "@/lib/cx";
import { incape } from "@/lib/incape";

export function CapBlog({
  urma,
  titlu,
  text,
  imagine,
  children,
}: {
  urma: ReturnType<typeof urmaDe> & { structurat?: boolean };
  titlu: string;
  text: string;
  imagine?: StaticImageData;
  /** Sub introducere: categoriile sau datele articolului. */
  children?: React.ReactNode;
}) {
  return (
    <header data-loc-scena="blog" className="relative overflow-hidden bg-linear-to-b from-apa-lumina/80 to-apa-lumina/40">
      <div className="cadru pt-[calc(0.5rem+var(--sub-antet,0px))] pb-8 lg:pt-[calc(1.5rem+var(--sub-antet,0px))] lg:pb-12">
        <Breadcrumb {...urma} />
        <div className="grid items-end gap-x-8 pt-3 sm:grid-cols-[minmax(0,1fr)_12rem] lg:grid-cols-12">
          <div className={cx("@container space-y-4 self-center", imagine ? "lg:col-span-8" : "sm:col-span-2 lg:col-span-10")}>
            <h1
              className="titlu-incape text-balance sm:[--marime:var(--text-4xl)] sm:[--rand:var(--text-4xl--line-height)] lg:[--marime:var(--text-5xl)] lg:[--rand:var(--text-5xl--line-height)]"
              style={incape(titlu)}
            >
              {titlu}
            </h1>
            <p className="max-w-xl lg:text-lg">{text}</p>
            {children}
          </div>
          {imagine && (
            <Image
              src={imagine}
              alt=""
              sizes="(width >= 64rem) 18rem, 12rem"
              preload
              className="hidden aspect-4/5 w-full mask-radial-[60%_56%] mask-radial-from-70% mask-x-from-70% mask-y-from-85% object-cover sm:block lg:col-span-3 lg:col-start-10 lg:max-h-80"
            />
          )}
        </div>
      </div>
    </header>
  );
}
