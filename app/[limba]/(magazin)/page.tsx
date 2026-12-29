/**
 * Pagina principală. `Erou` rămâne primul element întors (componente/magazin/
 * Continut.tsx); fiecare secțiune își pune singură `cadru`. O secțiune fără date
 * reale nu apare.
 */
import type { Metadata } from "next";
import { ArticoleRecente } from "@/componente/acasa/Articole";
import { BannerPrincipal } from "@/componente/acasa/BannerPrincipal";
import { Calculator } from "@/componente/acasa/Calculator";
import { Calitate } from "@/componente/acasa/Calitate";
import { Categorii } from "@/componente/acasa/Categorii";
import { ComandaRapida } from "@/componente/acasa/ComandaRapida";
import { Companii } from "@/componente/acasa/Companii";
import { CumFunctioneaza } from "@/componente/acasa/CumFunctioneaza";
import { cuPretAcum, fapteComanda, textConfirmare, type ProdusAcasa, type Zone } from "@/componente/acasa/date";
import { Intrebari } from "@/componente/acasa/Intrebari";
import { OferteCurente } from "@/componente/acasa/Oferte";
import { Populare } from "@/componente/acasa/Populare";
import { Recenzii } from "@/componente/acasa/Recenzii";
import { Sanatate } from "@/componente/acasa/Sanatate";
import { TitluSectiune } from "@/componente/acasa/Titlu";
import { Erou } from "@/componente/magazin/Erou";
import { AjutorCantitate } from "@/componente/magazin/AjutorCantitate";
import { Peisaj } from "@/componente/magazin/Peisaj";
import { categoriiCuPret } from "@/componente/magazin/ListaCategorii";
import { DateStructurate } from "@/componente/seo/DateStructurate";
import { rute } from "@/config/rute";
import { site } from "@/config/site";
import { getDictionar } from "@/dictionare";
import type { Dictionar } from "@/dictionare/ro";
import { listaArticole } from "@/lib/date/in-limba";
import { bannerActiv } from "@/lib/date/in-limba";
import { listaOferte, preturiCuOferta } from "@/lib/date/in-limba";
import { getIntrebari } from "@/lib/date/in-limba";
import { calitateaApei, listaProduse } from "@/lib/date/in-limba";
import { listaRecenzii } from "@/lib/date/in-limba";
import { ipotezaConsum } from "@/lib/date/in-limba";
import { vanzariPeProdus } from "@/lib/date/vanzari";
import { listaZone, pragLivrare } from "@/lib/date/in-limba";
import { formatLei, pretPeLitru } from "@/lib/preturi/format";
import { organizatie, siteWeb } from "@/lib/seo/date-structurate";
import { metadataRuta } from "@/lib/seo/metadata";
import { urlFisier } from "@/lib/stocare/url";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("acasa");
}

const peLitru = (p: ProdusAcasa) => pretPeLitru(p.pretAcum, p.volumMl, p.unitati);

/** Întrebările din panou; fără ele, cele din dicționar, cu cifrele din zonele de livrare. */
function intrebariImplicite(dict: Dictionar, zone: Zone) {
  const t = dict.acasa.intrebari;
  const cost = zone
    .map((z) => {
      const rand = t.cost.zona
        .replace("{zona}", () => z.nume)
        .replace("{cost}", formatLei(z.cost))
        .replace("{termen}", () => z.termen);
      return z.pragGratuit === null ? rand : `${rand} ${t.cost.gratuit.replace("{suma}", formatLei(z.pragGratuit))}`;
    })
    .join(" ");
  return [
    { intrebare: t.cum.titlu, raspuns: t.cum.text },
    ...(cost ? [{ intrebare: t.cost.titlu, raspuns: zone.some((z) => z.esteTest) ? `${cost} (${dict.antet.deTest})` : cost }] : []),
    { intrebare: t.plata.titlu, raspuns: t.plata.text },
    { intrebare: t.litru.titlu, raspuns: t.litru.text },
    { intrebare: t.firme.titlu, raspuns: t.firme.text },
  ];
}

export default async function Acasa() {
  const [dict, lista, preturi, vanzari, categorii, banner, oferte, zone, prag, ipoteza, apa, recenzii, articole, dinPanou] =
    await Promise.all([
      getDictionar(),
      listaProduse(),
      preturiCuOferta(),
      vanzariPeProdus(),
      categoriiCuPret(),
      bannerActiv("acasa-principal"),
      listaOferte(),
      listaZone(),
      pragLivrare(),
      ipotezaConsum(),
      calitateaApei(),
      listaRecenzii(),
      listaArticole(),
      getIntrebari("intrebari-frecvente"),
    ]);
  const t = dict.acasa;

  const produse = cuPretAcum(lista, preturi);
  const inStoc = produse.filter((p) => p.inStoc);
  // cele mai comandate; fără comenzi (sau la egalitate), ordinea din panou
  const rapide = [...inStoc].sort((a, b) => (vanzari[b.slug] ?? 0) - (vanzari[a.slug] ?? 0)).slice(0, 3);
  // fără repetiții: ce e deja în comanda rapidă nu mai apare o dată
  const populare = produse.filter((p) => p.popular && !rapide.includes(p)).slice(0, 4);
  const ieftin = inStoc.filter((p) => p.volumMl > 0).sort((a, b) => peLitru(a) - peLitru(b));
  const oferteActive = oferte.filter((o) => o.pret !== null).slice(0, 2);
  const categoriiPline = categorii.filter((c) => c.produse > 0);
  const intrebari = dinPanou.length ? dinPanou.slice(0, 6) : intrebariImplicite(dict, zone);

  const textErou = ieftin[0]
    ? t.erou.textPret.replace("{pret}", formatLei(peLitru(ieftin[0]))) + (ieftin[0].esteTest ? ` (${dict.antet.deTest})` : "")
    : t.erou.text;

  return (
    <>
      <Erou
        supratitlu={t.erou.supratitlu}
        titlu={t.erou.titlu}
        text={textErou}
        buton={{ eticheta: t.erou.buton, href: rapide.length ? "#comanda-rapida" : rute.produse.cale }}
        legatura={{ eticheta: t.erou.companii, href: rute.companii.cale }}
        alt={dict.componente.fotografii.erou}
      />

      {rapide.length > 0 && <ComandaRapida produse={rapide} fapte={fapteComanda(dict, zone, prag)} dict={dict} />}
      <Sanatate dict={dict} href={ieftin.length > 0 ? "#calculator" : undefined} />
      {banner && <BannerPrincipal banner={banner} dict={dict} />}
      {populare.length > 0 && <Populare produse={populare} dict={dict} />}
      {oferteActive.length > 0 && <OferteCurente oferte={oferteActive} dict={dict} />}
      {categoriiPline.length > 0 && <Categorii categorii={categoriiPline} dict={dict} />}

      <Peisaj
        peisaj="vale"
        asezare="sub"
        titlu={t.vale.titlu}
        text={t.vale.text}
        alt={dict.componente.peisaje.vale}
        credit={dict.componente.crediteFoto.vale}
        buton={{ eticheta: t.vale.buton, href: rute.produse.cale }}
      />

      <CumFunctioneaza zone={zone} dict={dict} />

      <Peisaj
        peisaj="izvor"
        asezare="alaturi"
        titlu={t.izvor.titlu}
        text={t.izvor.text}
        alt={dict.componente.peisaje.izvor}
        credit={dict.componente.crediteFoto.izvor}
        buton={{ eticheta: t.izvor.buton, href: rute.produse.cale }}
        legatura={ieftin.length > 0 ? { eticheta: t.izvor.calculeaza, href: "#calculator" } : undefined}
      />

      {ieftin.length > 0 && (
        <section id="calculator" aria-labelledby="calculator-titlu" className="scroll-mt-4 bg-spuma py-12 lg:py-24">
          <div className="cadru">
            <TitluSectiune id="calculator-titlu" titlu={t.calculator.titlu} text={t.calculator.text} className="mb-8 lg:mb-12" />
            <Calculator
              produse={ieftin.slice(0, 3).map((p) => ({
                slug: p.slug,
                nume: p.nume,
                litri: (p.volumMl * p.unitati) / 1000,
                pret: p.pretAcum,
                imagine: p.imagine && { src: urlFisier(p.imagine.cheie), alt: p.imagine.alt },
                esteTest: p.esteTest,
              }))}
              ipoteza={ipoteza}
              prag={prag && prag.suma > 0 ? prag.suma : null}
              texte={{ ...t.calculator, moneda: dict.componente.moneda, deTest: dict.comun.produsDeTest }}
              textePrag={{ ...dict.componente.livrare, moneda: dict.componente.moneda }}
              confirmare={textConfirmare(dict)}
            />
          </div>
        </section>
      )}

      <Companii dict={dict} />
      {apa && <Calitate apa={apa} dict={dict} />}
      {recenzii.length > 0 && <Recenzii recenzii={recenzii} dict={dict} />}
      {articole.length > 0 && <ArticoleRecente articole={articole.slice(0, 3)} dict={dict} />}
      <Intrebari intrebari={intrebari} dict={dict} />
      <AjutorCantitate dict={dict} className="mt-12 lg:mt-24" />

      <DateStructurate noduri={[organizatie(site, { cuDateleFirmei: true }), siteWeb()]} />
    </>
  );
}
