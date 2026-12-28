import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CardOferta } from "@/componente/magazin/CardOferta";
import { PaginaSchelet, urmaDe } from "@/componente/magazin/PaginaSchelet";
import { Fotografie, perioadaOfertei, textePret } from "@/componente/magazin/Vitrina";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { getOferta, listaOferte } from "@/lib/date/oferte";
import { parametriSlug } from "@/lib/date/parametri";
import { getRedirect } from "@/lib/date/redirecturi";
import { metadataNegasit, metadataOferta } from "@/lib/seo/pagini";

export const ensureStatic = "navigation";
// Pagina așteaptă rezultatul întreg, ca 404 să fie cod real: nu validăm navigarea instant.
export const instant = false;

export async function generateStaticParams() {
  const lista = await listaOferte();
  return parametriSlug(lista.map((element) => element.slug));
}

export async function generateMetadata({
  params,
}: PageProps<"/[limba]/oferte/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const oferta = await getOferta(slug);
  return oferta ? metadataOferta(oferta) : metadataNegasit();
}

export default async function Pagina({ params }: PageProps<"/[limba]/oferte/[slug]">) {
  // verificarea rămâne în afara oricărui <Suspense>, ca 404 să fie cod real
  const { slug } = await params;
  const oferta = await getOferta(slug);
  if (!oferta) {
    // numai cereri fără parametri: pe celelalte le-a tratat deja Proxy
    const destinatie = await getRedirect(`/oferte/${slug}`);
    if (destinatie) permanentRedirect(destinatie);
    notFound();
  }

  const dict = await getDictionar();
  const texte = textePret(dict).oferta;
  const comune = {
    nume: oferta.nume,
    hrefAlternative: rute.oferte.cale,
    include: oferta.include,
    perioada: perioadaOfertei(dict, oferta),
    conditii: oferta.conditii,
    imagine: <Fotografie imagine={oferta.imagine} sizes="(width >= 48rem) 44rem, 100vw" preload />,
    // cardul repetă numele ofertei, deja în H1: rămâne pe nivelul următor
    nivel: 2 as const,
  };

  // provizoriu: pagina completă, cu butonul de cumpărare, vine în Task 14
  return (
    <PaginaSchelet
      urma={{
        ...urmaDe(dict, { nume: dict.navigare.oferte, href: rute.oferte.cale }, { nume: oferta.nume }),
        structurat: !oferta.esteTest,
      }}
      titlu={oferta.nume}
      text={oferta.esteTest ? dict.comun.ofertaDeTest : oferta.rezumat}
      deTest={oferta.esteTest}
    >
      {oferta.incheiata ? (
        <CardOferta {...comune} incheiata href={rute.oferte.cale} texte={texte} />
      ) : oferta.pret !== null ? (
        <CardOferta
          {...comune}
          pret={oferta.pret}
          pretFaraOferta={oferta.pretFaraOferta ?? undefined}
          href={oferta.primulProdus ? `/produs/${oferta.primulProdus}` : rute.produse.cale}
          texte={{ ...texte, vezi: texte.veziProdus }}
        />
      ) : null}
      {oferta.continut && <p className="max-w-prose whitespace-pre-line">{oferta.continut}</p>}
    </PaginaSchelet>
  );
}
