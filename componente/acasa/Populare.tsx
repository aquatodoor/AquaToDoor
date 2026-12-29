import { textAdauga, textConfirmare, type ProdusAcasa } from "@/componente/acasa/date";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import { ButonCos } from "@/componente/magazin/ButonCos";
import { CardProdus } from "@/componente/magazin/CardProdus";
import { Fotografie, textePret } from "@/componente/magazin/Vitrina";
import type { Dictionar } from "@/dictionare/ro";

export function Populare({ produse, dict }: { produse: ProdusAcasa[]; dict: Dictionar }) {
  // prețul tăiat este cel fără ofertă, nu un preț vechi
  const texte = { ...textePret(dict).produs, pretVechi: dict.acasa.rapida.faraOferta };
  return (
    <section aria-labelledby="populare-titlu" className="cadru pt-12 lg:pt-24">
      <TitluSectiune id="populare-titlu" titlu={dict.acasa.popular.titlu} />
      {/* pe telefon se trag cu degetul, altfel patru carduri mari ar lungi mult pagina; marginea
          de 6 px lasă loc inelului de focus */}
      <ul className="-mx-1.5 mt-6 flex snap-x snap-mandatory scroll-px-1.5 gap-4 overflow-x-auto p-1.5 min-[30rem]:grid min-[30rem]:grid-cols-2 min-[30rem]:overflow-visible sm:gap-6 lg:grid-cols-4">
        {produse.map((p) => (
          <li key={p.slug} className="w-[78%] shrink-0 snap-start min-[30rem]:w-auto">
            <CardProdus
              nume={p.nume}
              href={`/produs/${p.slug}`}
              volumMl={p.volumMl}
              unitati={p.unitati}
              pret={p.pretAcum}
              pretVechi={p.pretAcum < p.pret ? p.pret : undefined}
              expiraLa={p.expiraLa}
              inStoc={p.inStoc}
              deTest={p.esteTest}
              texte={texte}
              imagine={<Fotografie imagine={p.imagine} sizes="(width >= 64rem) 18rem, (width >= 30rem) 45vw, 75vw" />}
              actiuni={
                <ButonCos slug={p.slug} nume={p.nume} texte={textAdauga(dict)} confirmare={textConfirmare(dict)} />
              }
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
