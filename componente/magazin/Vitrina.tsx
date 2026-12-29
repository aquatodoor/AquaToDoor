/**
 * Produsele și ofertele din baza de date, cu aceleași carduri peste tot. Paginile
 * complete (filtre, cumpărare) vin în task-urile lor.
 */
import Image from "next/image";
import type { ProdusAcasa } from "@/componente/acasa/date";
import { PanaLa } from "@/componente/oferte/PanaLa";
import { CardOferta } from "@/componente/magazin/CardOferta";
import { CardProdus } from "@/componente/magazin/CardProdus";
import { rute } from "@/config/rute";
import type { Dictionar } from "@/dictionare/ro";
import type { OfertaPublica } from "@/lib/date/in-limba";
import { urlFisier } from "@/lib/stocare/url";

type Imagine = { cheie: string; latime: number; inaltime: number; alt: string };

/** O imagine încărcată din panou, cu dimensiunile ei reale: fără salturi de așezare. */
export function Fotografie({ imagine, sizes, preload }: { imagine: Imagine | null; sizes: string; preload?: boolean }) {
  if (!imagine) return null;
  return (
    <Image src={urlFisier(imagine.cheie)} width={imagine.latime} height={imagine.inaltime} alt={imagine.alt} sizes={sizes} preload={preload} fetchPriority={preload ? "high" : undefined} />
  );
}

export function textePret(dict: Dictionar) {
  const c = dict.componente;
  return {
    produs: { ...c.card, moneda: c.moneda, deTest: dict.comun.produsDeTest },
    oferta: { ...c.oferta, reducere: c.card.reducere, moneda: c.moneda },
  };
}

export function GrilaProduse({ produse, dict }: { produse: ProdusAcasa[]; dict: Dictionar }) {
  if (!produse.length) return null;
  const texte = { ...textePret(dict).produs, pretVechi: dict.acasa.rapida.faraOferta };
  return (
    <section>
      {/* titlul cardurilor este h3: între el și h1 trebuie un h2 */}
      <h2 className="sr-only">{dict.sectiuni.produse}</h2>
      <ul className="grid grid-cols-1 gap-4 min-[30rem]:grid-cols-2 sm:gap-6">
        {produse.map((p) => (
          <li key={p.slug}>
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
              imagine={<Fotografie imagine={p.imagine} sizes="(width >= 48rem) 22rem, (width >= 30rem) 45vw, 92vw" />}
              texte={texte}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function perioadaOfertei(dict: Dictionar, oferta: { incepeLa: string; seTerminaLa: string | null }) {
  const t = dict.componente.oferta;
  return (oferta.seTerminaLa ? t.perioada : t.faraTermen)
    .replace("{inceput}", oferta.incepeLa)
    .replace("{sfarsit}", oferta.seTerminaLa ?? "");
}

export function ListaOferte({ oferte, dict, faraTitlu }: { oferte: OfertaPublica[]; dict: Dictionar; faraTitlu?: boolean }) {
  // fără preț, adică un produs al ei nu mai e în magazin: nu se poate cumpăra
  const deVanzare = oferte.filter((o) => o.pret !== null);
  if (!deVanzare.length) return null;
  return (
    <section>
      {/* cine are deja un h2 deasupra nu mai primește unul ascuns */}
      {!faraTitlu && <h2 className="sr-only">{dict.sectiuni.oferte}</h2>}
      <ul className="space-y-6">
        {deVanzare.map((o) => (
          <PanaLa key={o.slug} moment={o.expiraLa}>
            <li>
              <CardOferta
                beneficiu={
                  o.tip === "LIVRARE_GRATUITA"
                    ? dict.oferte.livrareGratuita
                    : o.pretPentru
                      ? dict.oferte.pretPentru.replace("{produs}", () => o.pretPentru!)
                      : undefined
                }
                nume={o.nume}
                href={`${rute.oferte.cale}/${o.slug}`}
                hrefAlternative={rute.oferte.cale}
                include={o.include}
                pret={o.pret!}
                pretFaraOferta={o.pretFaraOferta ?? undefined}
                perioada={perioadaOfertei(dict, o)}
                conditii={o.conditii}
                texte={textePret(dict).oferta}
                imagine={<Fotografie imagine={o.imagine} sizes="(width >= 48rem) 44rem, 100vw" />}
              />
            </li>
          </PanaLa>
        ))}
      </ul>
    </section>
  );
}
