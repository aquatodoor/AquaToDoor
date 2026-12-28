import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { PaginaSchelet, urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Fotografie } from "@/componente/magazin/Vitrina";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { getArticol, listaArticole } from "@/lib/date/articole";
import { parametriSlug } from "@/lib/date/parametri";
import { getRedirect } from "@/lib/date/redirecturi";
import { pune } from "@/lib/seo/compune";
import { articolBlog } from "@/lib/seo/date-structurate";
import { metadataArticol, metadataNegasit } from "@/lib/seo/pagini";
import { formatData } from "@/lib/timp";

export const ensureStatic = "navigation";
// Pagina așteaptă rezultatul întreg, ca 404 să fie cod real: nu validăm navigarea instant.
export const instant = false;

export async function generateStaticParams() {
  const lista = await listaArticole();
  return parametriSlug(lista.map((element) => element.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/[limba]/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const inregistrare = await getArticol(slug);
  return inregistrare ? metadataArticol(inregistrare) : metadataNegasit();
}

export default async function Pagina({ params }: PageProps<"/[limba]/blog/[slug]">) {
  // verificarea rămâne în afara oricărui <Suspense>, ca 404 să fie cod real
  const { slug } = await params;
  const inregistrare = await getArticol(slug);
  if (!inregistrare) {
    const destinatie = await getRedirect(`/blog/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }

  const dict = await getDictionar();
  const t = dict.articol;
  const publicat = inregistrare.publicatLa && formatData(new Date(inregistrare.publicatLa));
  const actualizat = formatData(new Date(inregistrare.actualizatLa));
  // provizoriu: textul articolului, cuprinsul și articolele asociate vin în Task 21
  return (
    <PaginaSchelet
      urma={{
        ...urmaDe(
          dict,
          { nume: dict.navigare.blog, href: rute.blog.cale },
          { nume: inregistrare.categorie.nume, href: `${rute.blog.cale}/categorie/${inregistrare.categorie.slug}` },
          { nume: inregistrare.titlu },
        ),
        structurat: !inregistrare.esteTest && !inregistrare.categorie.esteTest,
      }}
      titlu={inregistrare.titlu}
      text={inregistrare.esteTest ? dict.comun.articolDeTest : inregistrare.rezumat}
      deTest={inregistrare.esteTest}
    >
      <DateStructurate noduri={[articolBlog(inregistrare)]} />
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-slab [&>li]:min-w-0">
        <li>{pune(t.autor, { nume: inregistrare.autor.nume })}</li>
        {publicat && <li>{pune(t.publicat, { data: publicat })}</li>}
        {actualizat !== publicat && <li>{pune(t.actualizat, { data: actualizat })}</li>}
      </ul>
      {inregistrare.imagine && (
        <div className="overflow-hidden rounded-card bg-spuma [&>img]:h-auto [&>img]:w-full">
          <Fotografie imagine={inregistrare.imagine} sizes="(width >= 48rem) 44rem, 92vw" preload />
        </div>
      )}
    </PaginaSchelet>
  );
}
