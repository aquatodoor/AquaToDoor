/** Capul unei secțiuni: linia de nivel, titlul și o frază concretă. */
import Link from "@/componente/magazin/Legatura";
import { Iconita } from "@/componente/ui/Iconita";
import { cx } from "@/lib/cx";

export function TitluSectiune({
  id,
  titlu,
  text,
  className,
  children,
}: {
  id: string;
  titlu: string;
  text?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cx("border-t border-ink pt-4 lg:pt-6", className)}>
      <h2 id={id} className="text-3xl">
        {titlu}
      </h2>
      {text && <p className="mt-2 max-w-md text-ink-slab lg:mt-4">{text}</p>}
      {children}
    </div>
  );
}

export function LegaturaSectiune({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={cx("group inline-flex min-h-11 items-center gap-2 font-bold text-primary hover:text-primary-hover", className)}>
      {children}
      <Iconita nume="sageata" className="size-4 transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
