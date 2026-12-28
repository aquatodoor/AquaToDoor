import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Fotografie } from "@/componente/magazin/Vitrina";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Disponibilitate, Epuizat } from "@/componente/ui/Etichete";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { getProdus, listaProduse } from "@/lib/date/produse";
import { parametriSlug } from "@/lib/date/parametri";
import { getRedirect } from "@/lib/date/redirecturi";
import { incape } from "@/lib/incape";
import { formatLei, pretPeLitru } from "@/lib/preturi/format";
import { cantitate, pune } from "@/lib/seo/compune";
import { produs as produsStructurat } from "@/lib/seo/date-structurate";
import { metadataNegasit, metadataProdus } from "@/lib/seo/pagini";

export const ensureStatic = "navigation";
// Pagina așteaptă rezultatul întreg, ca 404 să fie cod real: nu validăm navigarea instant.
export const instant = false;

export async function generateStaticParams() {
  const lista = await listaProduse();
  return parametriSlug(lista.map((element) => element.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/[limba]/produs/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const produs = await getProdus(slug);
  return produs ? metadataProdus(produs) : metadataNegasit();
}

export default async function Pagina({ params }: PageProps<"/[limba]/produs/[slug]">) {
  // verificarea rămâne în afara oricărui <Suspense>, ca 404 să fie cod real
  const { slug } = await params;
  const produs = await getProdus(slug);
  if (!produs) {
    // numai cereri fără parametri: pe celelalte le-a tratat deja Proxy
    const destinatie = await getRedirect(`/produs/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }

  const dict = await getDictionar();
  const texte = dict.componente.card;
  const lei = (bani: number) => `${formatLei(bani)} ${dict.componente.moneda}`;
  const [prima, ...restul] = produs.imagini;
  const marime = cantitate(produs.volumMl, produs.unitati, dict);

  // provizoriu: pagina completă (galerie, cumpărare, analiză) vine în Task 13
  return (
    <article className="space-y-8">
      <Breadcrumb
        structurat={!produs.esteTest}
        {...urmaDe(
          dict,
          { nume: dict.navigare.produse, href: rute.produse.cale },
          ...(produs.categorie ? [{ nume: produs.categorie.nume, href: `${rute.produse.cale}/${produs.categorie.slug}` }] : []),
          { nume: produs.nume },
        )}
      />
      <DateStructurate
        noduri={produsStructurat(
          { ...produs, descriere: produs.descriere || produs.rezumat, marime },
          produs.familie ? { familie: produs.familie, variante: produs.variante } : undefined,
        )}
      />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
        <div className="aspect-4/5 overflow-hidden rounded-card bg-spuma [&>img]:size-full [&>img]:object-cover">
          <Fotografie imagine={prima ?? null} sizes="(width >= 48rem) 22rem, 92vw" preload />
        </div>
        <div className="space-y-4">
          <div className="@container">
            <p className="text-sm text-ink-slab">{marime}</p>
            <h1 className="titlu-incape mt-1" style={incape(produs.nume)}>
              {produs.nume}
            </h1>
            <p className="mt-1 text-sm text-ink-slab">{pune(dict.produs.cod, { sku: produs.sku })}</p>
          </div>
          {produs.rezumat && <p className="text-ink-slab">{produs.rezumat}</p>}
          <div>
            <p className="font-titlu text-4xl whitespace-nowrap tabular-nums">{lei(produs.pret)}</p>
            <p className="text-sm text-ink-slab">
              {lei(pretPeLitru(produs.pret, produs.volumMl, produs.unitati))}
              {texte.peLitru}
            </p>
          </div>
          {produs.inStoc ? <Disponibilitate inStoc text={texte.inStoc} /> : <Epuizat text={texte.epuizat} />}
          {produs.esteTest && (
            <p className="border-l-4 border-avertizare bg-fundal-avertizare px-4 py-3">{dict.comun.produsDeTest}</p>
          )}
        </div>
      </div>
      {produs.descriere && <p className="max-w-prose whitespace-pre-line">{produs.descriere}</p>}
      {produs.familie && produs.variante.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl">{pune(dict.sectiuni.alteMarimi, { familie: produs.familie })}</h2>
          <ul className="divide-y border-y">
            {produs.variante.map((v) => (
              <li key={v.slug}>
                <Link href={`/produs/${v.slug}`} className="flex flex-wrap justify-between gap-x-4 py-3 tabular-nums">
                  <span className="min-w-0">
                    <span className="text-primary underline underline-offset-4">{cantitate(v.volumMl, v.unitati, dict)}</span>
                    <span className="block text-sm text-ink-slab">{pune(dict.produs.cod, { sku: v.sku })}</span>
                  </span>
                  <span>{lei(v.pret)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {restul.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {restul.map((imagine) => (
            <li key={imagine.cheie} className="aspect-4/5 overflow-hidden rounded-card bg-spuma [&>img]:size-full [&>img]:object-cover">
              <Fotografie imagine={imagine} sizes="(width >= 48rem) 15rem, 45vw" />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
