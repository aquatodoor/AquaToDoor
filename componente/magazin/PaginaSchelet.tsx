import Link from "@/componente/magazin/Legatura";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import { incape } from "@/lib/incape";

type Legatura = { href: string; text: string; nota?: string };
type Element = { nume: string; href?: string };

/**
 * Firimiturile unei pagini interioare: prima pagină, apoi elementele date. Pe o
 * pagină de test se adaugă `structurat: false`, ca să nu ajungă în date.
 */
export const urmaDe = (dict: Dictionar, ...elemente: Element[]) => ({
  eticheta: dict.componente.breadcrumb,
  elemente: [{ nume: dict.navigare.acasa, href: rute.acasa.cale }, ...elemente],
});

/** Conținutul provizoriu al unei pagini, până la task-ul care o construiește. */
export function PaginaSchelet({
  urma,
  titlu,
  text,
  deTest = false,
  grupuri = [],
  children,
}: {
  /** Firimiturile paginilor interioare; prima pagină nu are. */
  urma?: ReturnType<typeof urmaDe> & { structurat?: boolean };
  titlu: string;
  text: string;
  /** Textul anunță date de test și se vede ca atare. */
  deTest?: boolean;
  grupuri?: { titlu: string; legaturi: Legatura[] }[];
  /** Ce se arată din datele paginii, sub text. */
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-8">
      {urma && <Breadcrumb {...urma} />}
      <div className="@container space-y-3">
        <h1
          className="titlu-incape text-balance sm:[--marime:var(--text-4xl)] sm:[--rand:var(--text-4xl--line-height)]"
          style={incape(titlu)}
        >
          {titlu}
        </h1>
        <p className={deTest ? "border-l-4 border-avertizare bg-fundal-avertizare px-4 py-3 text-ink" : "text-ink-slab"}>
          {text}
        </p>
      </div>
      {children}
      {grupuri.map((grup) => (
        <section key={grup.titlu} className="space-y-3">
          <h2 className="text-xl font-semibold">{grup.titlu}</h2>
          <ul className="space-y-2">
            {grup.legaturi.map((legatura) => (
              <li key={legatura.href}>
                <Link href={legatura.href} className="text-primary underline underline-offset-4 hover:text-primary-hover">
                  {legatura.text}
                </Link>
                {legatura.nota && <span className="block text-sm text-ink-slab">{legatura.nota}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
