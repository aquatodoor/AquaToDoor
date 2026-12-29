import type { Metadata } from "next";
import Image from "next/image";
import { fotografii } from "@/componente/grafica/fotografii";
import { Erou } from "@/componente/magazin/Erou";
import { BaraLivrare } from "@/componente/magazin/BaraLivrare";
import { Banner } from "@/componente/magazin/Banner";
import { CardOferta } from "@/componente/magazin/CardOferta";
import { CardProdus, CardProdusSchelet } from "@/componente/magazin/CardProdus";
import { TabelCompozitie } from "@/componente/magazin/TabelCompozitie";
import { Acordeon } from "@/componente/ui/Acordeon";
import { Breadcrumb } from "@/componente/ui/Breadcrumb";
import { Buton, type VariantaButon } from "@/componente/ui/Buton";
import { Bifa, Camp, CampLista, CampText, Comutator } from "@/componente/ui/Camp";
import { Disponibilitate, Eticheta, Reducere } from "@/componente/ui/Etichete";
import { Iconita, numeIconite } from "@/componente/ui/Iconita";
import { Paleta } from "@/componente/ui/Paleta";
import { SelectorCantitate } from "@/componente/ui/SelectorCantitate";
import { Incarcare, StareEroare, StareGoala } from "@/componente/ui/Stari";
import { FurnizorToast, Toast } from "@/componente/ui/Toast";
import { rute } from "@/config/rute";
import { getDictionar } from "@/dictionare";
import { cx } from "@/lib/cx";
import { metadataRuta } from "@/lib/seo/metadata";
import { DemoAdauga, DemoSertar, DemoToast } from "./Demonstratii";
import { Sectiune } from "./Sectiune";

export async function generateMetadata(): Promise<Metadata> {
  return metadataRuta("designSystem");
}

/** Cum arată un buton în fiecare stare, fără să treci cu mouse-ul peste el. */
const stariButon = [
  {},
  { "data-stare": "indicat" },
  { className: "outline-2 outline-offset-4 outline-primary" },
  { "data-stare": "apasat", className: "translate-y-px" },
  { disabled: true },
  { incarca: true },
];

const apasat: Record<Exclude<VariantaButon, "discret">, string> = {
  cumpara: "bg-accent-apasat!",
  principal: "bg-adanc!",
  secundar: "bg-apa-lumina!",
};

/** Toate componentele la un loc, cu date de exemplu. */
export default async function DesignSystem() {
  const dict = await getDictionar();
  const d = dict.designSystem;
  const c = dict.componente;
  const s = d.sectiuni;
  const texteCard = { ...c.card, moneda: c.moneda, deTest: dict.comun.produsDeTest };
  const texteAdauga = { ...c.adauga, cantitate: c.cantitate };
  const toastAdaugat = { ton: "succes", ...d.toast.succes } as const;
  const texteOferta = { ...c.oferta, reducere: c.card.reducere, moneda: c.moneda };
  const compozitie = {
    calciu: 42,
    magneziu: 14,
    sodiu: 9,
    potasiu: 2.5,
    bicarbonati: 190,
    sulfati: 24,
    cloruri: 11,
    nitrati: 3,
    mineralizare: 310,
    ph: 7.4,
    buletinNr: d.analiza.numar,
    buletinData: d.analiza.data,
  };
  const texteCompozitie = c.compozitie;

  const alt = c.fotografii;
  /** O fotografie 4:5 din card sau din galerie. */
  const poza = (src: typeof fotografii.bidon, text: string, sizes = "(width >= 80rem) 18rem, (width >= 40rem) 45vw, 90vw") => (
    <Image src={src} alt={text} sizes={sizes} />
  );
  const mica = (src: typeof fotografii.bidon) => <Image src={src} alt="" sizes="4rem" />;

  const produse = [
    { nume: d.produse.bidon, volumMl: 9000, pret: 3400, pretVechi: 4000, inStoc: true, imagine: poza(fotografii.bidon, alt.bidon) },
    { nume: d.produse.pachet, volumMl: 1500, unitati: 6, pret: 5400, inStoc: true, imagine: poza(fotografii.bax, alt.bax) },
    { nume: d.produse.sticla, volumMl: 1500, pret: 1400, inStoc: true, imagine: poza(fotografii.sticla15, alt.sticla15) },
    { nume: d.produse.epuizat, volumMl: 500, pret: 900, inStoc: false, imagine: poza(fotografii.sticla05, alt.sticla05) },
  ];
  const galerie = [
    { src: fotografii.bidonPahar, text: alt.bidonPahar },
    { src: fotografii.bidon, text: alt.bidon },
    { src: fotografii.bax, text: alt.bax },
    { src: fotografii.sticla05, text: alt.sticla05 },
  ];

  return (
    <FurnizorToast texte={c.toast}>
      <main id="continut" className="flex-1">
        <Erou
          {...d.hero}
          alt={alt.erou}
          buton={{ eticheta: d.hero.buton, href: rute.produse.cale }}
          legatura={{ eticheta: d.hero.companii, href: rute.companii.cale }}
        />

        <header className="cadru space-y-4 pt-10">
          <h2 className="text-2xl">{dict.pagini.designSystem}</h2>
          <p className="max-w-2xl">{d.introducere}</p>
          <p className="flex items-start gap-2 text-sm text-avertizare">
            <Iconita nume="info" className="mt-1 size-4" />
            {d.exemplu}
          </p>
          <nav aria-label={d.cuprins}>
            <ul className="flex flex-wrap gap-x-5 text-sm">
              {Object.entries(s).map(([id, sectiune]) => (
                <li key={id}>
                  <a href={`#${id}`} className="inline-flex min-h-11 min-w-11 items-center font-bold underline-offset-8 hover:text-primary hover:underline">
                    {sectiune.titlu}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </header>

        <Sectiune id="produse" lata {...s.produse}>
          <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {produse.map((produs) => (
              <li key={produs.nume}>
                <CardProdus
                  {...produs}
                  href={rute.produse.cale}
                  texte={texteCard}
                  actiuni={<DemoAdauga texte={texteAdauga} inStoc={produs.inStoc} toast={toastAdaugat} />}
                />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink-slab">{d.produse.imagini}</p>
        </Sectiune>

        <Sectiune id="oferte" lata {...s.oferte} className="bg-fundal-adanc">
          <div className="space-y-10">
            <CardOferta
              nume={d.oferta.nume}
              href={rute.oferte.cale}
              hrefAlternative={rute.oferte.cale}
              include={d.oferta.include}
              // 2 baxuri (2 × 54 lei) și un bidon (34 lei), ca în cardurile de produs
              pret={12000}
              pretFaraOferta={14200}
              perioada={d.oferta.perioada}
              conditii={d.oferta.conditii}
              texte={texteOferta}
              imagine={<Image src={fotografii.ofertaBirou} alt={alt.oferta} sizes="(width >= 80rem) 43rem, (width >= 64rem) 60vw, 100vw" />}
            />
            <Banner
              nivel="h3"
              titlu={d.banner.titlu}
              text={d.banner.text}
              buton={{ eticheta: d.banner.buton, href: rute.oferte.cale }}
              imagine={<Image src={fotografii.bannerBidon} alt={alt.bannerBidon} sizes="(width >= 80rem) 74rem, 100vw" />}
            />
            <CardOferta
              incheiata
              nume={d.oferta.numeVechi}
              href={rute.oferte.cale}
              hrefAlternative={rute.oferte.cale}
              include={d.oferta.includeVechi}
              perioada={d.oferta.perioadaVeche}
              texte={texteOferta}
              imagine={<Image src={fotografii.ofertaBidoane} alt={alt.bidoane} sizes="(width >= 80rem) 43rem, (width >= 64rem) 60vw, 100vw" />}
            />
          </div>
        </Sectiune>

        <Sectiune id="fotografie" lata {...s.fotografie}>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
            {galerie.map(({ src, text }) => (
              <li key={text}>
                <figure className="space-y-2">
                  <div className="overflow-hidden rounded-card bg-spuma [&>img]:h-auto [&>img]:w-full">
                    {poza(src, text, "(width >= 48rem) 22vw, 45vw")}
                  </div>
                  <figcaption className="text-sm text-ink-slab">{text}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </Sectiune>

        <Sectiune id="tipografie" {...s.tipografie}>
          <div className="space-y-8">
            <p className="font-titlu text-5xl tracking-tight">{d.tipografie.titlu}</p>
            <dl className="divide-y border-y">
              {(
                [
                  ["text-4xl", "font-titlu", d.tipografie.cifre],
                  ["text-3xl", "font-titlu", d.tipografie.diacritice],
                  ["text-2xl", "font-titlu", d.tipografie.chirilica],
                  ["text-xl", "font-titlu", d.tipografie.diacritice],
                  ["text-lg", "font-sans", d.tipografie.text],
                  ["text-base", "font-sans", d.tipografie.chirilica],
                  ["text-sm", "font-sans", d.tipografie.diacritice],
                  ["text-xs", "font-sans", d.tipografie.marunt],
                ] as const
              ).map(([marime, font, text]) => (
                <div key={marime} className="grid gap-x-6 py-4 sm:grid-cols-[6rem_1fr] sm:items-baseline">
                  <dt className="text-xs text-ink-slab tabular-nums">{marime}</dt>
                  <dd className={cx(marime, font, "min-w-0 break-words")}>{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Sectiune>

        <Sectiune id="forme" {...s.forme} className="bg-suprafata">
          <div className="space-y-8">
            <div>
              <p className="mb-2 text-sm font-bold">{d.forme.coloane}</p>
              <div aria-hidden="true" className="grid h-20 grid-cols-12 gap-1 sm:gap-4">
                {Array.from({ length: 12 }, (_, i) => (
                  <span key={i} className="grid place-items-end rounded-sm bg-apa-pal pb-1 text-center text-xs tabular-nums">
                    <span className="w-full">{i + 1}</span>
                  </span>
                ))}
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {(
                [
                  ["rounded-camp", d.forme.camp],
                  ["rounded-control", d.forme.control],
                  ["rounded-card", d.forme.card],
                  ["rounded-panou", d.forme.panou],
                ] as const
              ).map(([colt, text]) => (
                <li key={colt} className="space-y-2">
                  <div className={cx("h-28 border border-linie-camp bg-suprafata", colt)} />
                  <p className="text-sm">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </Sectiune>

        <Sectiune id="iconite" {...s.iconite} className="bg-suprafata">
          <dl className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
            {numeIconite.map((nume) => (
              <div key={nume} className="flex min-w-0 flex-col-reverse items-center gap-2 rounded-camp border py-4">
                <dt className="max-w-full truncate px-1 text-xs text-ink-slab">{nume}</dt>
                <dd>
                  <Iconita nume={nume} className="size-6" />
                </dd>
              </div>
            ))}
          </dl>
        </Sectiune>

        <Sectiune id="butoane" {...s.butoane}>
          <div className="space-y-8">
            {(["cumpara", "principal", "secundar"] as const).map((varianta) => (
              <ul key={varianta} className="grid grid-cols-2 items-end gap-x-4 gap-y-6 sm:grid-cols-3">
                {stariButon.map((stare, i) => (
                  <li key={i} className="flex min-w-0 flex-col items-start gap-2">
                    <span className="text-xs text-ink-slab">{d.butoane.stari[i]}</span>
                    <Buton
                      {...stare}
                      varianta={varianta}
                      textIncarcare={d.butoane.seTrimite}
                      className={cx("w-full px-2!", "className" in stare && stare.className, stare["data-stare"] === "apasat" && apasat[varianta])}
                    >
                      {d.butoane[varianta]}
                    </Buton>
                  </li>
                ))}
              </ul>
            ))}
            <div className="flex flex-wrap items-end gap-4 border-t pt-8">
              <Buton marime="mic" iconita="telefon">
                {d.butoane.mic}
              </Buton>
              <Buton marime="mediu" iconita="camion">
                {d.butoane.mediu}
              </Buton>
              <Buton marime="mare" iconita="repeta">
                {d.butoane.mare}
              </Buton>
              <Buton varianta="discret" iconitaDupa="sageata">
                {d.butoane.discret}
              </Buton>
              <Buton varianta="discret" disabled>
                {d.butoane.discret}
              </Buton>
            </div>
          </div>
        </Sectiune>

        <Sectiune id="campuri" {...s.campuri} className="bg-suprafata">
          <form className="grid gap-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Comutator
                legenda={d.campuri.tip}
                nume="tip"
                implicit="persoana"
                optiuni={[
                  { valoare: "persoana", eticheta: d.campuri.persoana },
                  { valoare: "companie", eticheta: d.campuri.companie },
                ]}
              />
            </div>
            <Camp eticheta={d.campuri.nume} placeholder={d.campuri.numeExemplu} required autoComplete="off" />
            <Camp eticheta={d.campuri.telefon} ajutor={d.campuri.telefonAjutor} type="tel" autoComplete="off" />
            <Camp eticheta={d.campuri.telefon} eroare={d.campuri.telefonEroare} type="tel" defaultValue="06912" autoComplete="off" />
            <Camp eticheta={d.campuri.adresa} seVerifica={d.campuri.adresaVerifica} autoComplete="off" />
            <Camp eticheta={d.campuri.dezactivat} disabled defaultValue="—" />
            <CampLista eticheta={d.campuri.interval}>
              {d.campuri.intervale.map((interval) => (
                <option key={interval}>{interval}</option>
              ))}
            </CampLista>
            <div className="sm:col-span-2">
              <CampText eticheta={d.campuri.observatii} placeholder={d.campuri.observatiiExemplu} />
            </div>
            <div className="sm:col-span-2">
              <Bifa eticheta={d.campuri.acord} defaultChecked />
              <Bifa eticheta={d.campuri.obligatoriu} eroare={d.campuri.obligatoriuEroare} />
            </div>
          </form>
        </Sectiune>

        <Sectiune id="etichete" {...s.etichete}>
          <div className="space-y-8">
            <div className="flex flex-wrap items-center gap-6">
              <Reducere text="−15%" descriere={d.etichete.descriereReducere} />
              <Disponibilitate inStoc text={c.card.inStoc} />
              <Disponibilitate inStoc={false} text={c.card.epuizat} />
            </div>
            <div className="flex flex-wrap gap-3">
              <Eticheta ton="oferta" iconita="eticheta">
                {d.etichete.oferta}
              </Eticheta>
              <Eticheta ton="succes" iconita="bifa">
                {d.etichete.succes}
              </Eticheta>
              <Eticheta ton="atentie" iconita="atentie">
                {d.etichete.atentie}
              </Eticheta>
              <Eticheta ton="eroare" iconita="eroare">
                {d.etichete.eroare}
              </Eticheta>
              <Eticheta iconita="repeta">{d.etichete.neutru}</Eticheta>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <SelectorCantitate texte={c.cantitate} implicit={2} />
              <SelectorCantitate texte={c.cantitate} />
              <SelectorCantitate texte={c.cantitate} dezactivat />
            </div>
            <div className="max-w-md space-y-6">
              <BaraLivrare subtotal={8800} prag={15000} texte={{ ...c.livrare, moneda: c.moneda }} />
              <BaraLivrare subtotal={16200} prag={15000} texte={{ ...c.livrare, moneda: c.moneda }} />
            </div>
          </div>
        </Sectiune>

        <Sectiune id="navigare" {...s.navigare} className="bg-suprafata">
          <div className="space-y-8">
            <Breadcrumb
              structurat={false}
              eticheta={c.breadcrumb}
              elemente={[
                { nume: d.breadcrumb[0], href: rute.acasa.cale },
                { nume: d.breadcrumb[1], href: rute.produse.cale },
                { nume: d.breadcrumb[2] },
              ]}
            />
            <Acordeon
              grup="intrebari"
              elemente={d.intrebari.map((intrebare, i) => ({
                titlu: intrebare.titlu,
                continut: <p>{intrebare.text}</p>,
                deschis: i === 0,
              }))}
            />
          </div>
        </Sectiune>

        <Sectiune id="analiza" {...s.analiza}>
          <div className="grid items-start gap-6 xl:grid-cols-[3fr_2fr]">
            <TabelCompozitie compozitie={compozitie} texte={texteCompozitie} />
            <TabelCompozitie texte={texteCompozitie} />
          </div>
        </Sectiune>

        <Sectiune id="stari" {...s.stari} className="bg-suprafata">
          <div className="grid items-start gap-6 md:grid-cols-2">
            <div className="rounded-card border">
              <StareGoala
                titlu={d.stari.golTitlu}
                text={d.stari.golText}
                actiune={
                  <Buton varianta="secundar" marime="mic" iconita="inchide">
                    {d.stari.sterge}
                  </Buton>
                }
              />
            </div>
            <div className="space-y-6">
              <StareEroare
                titlu={d.stari.eroareTitlu}
                text={d.stari.eroareText}
                actiune={
                  <Buton varianta="secundar" marime="mic" iconita="repeta">
                    {d.stari.reincearca}
                  </Buton>
                }
              />
              <div className="rounded-card border px-6">
                <Incarcare eticheta={d.stari.seIncarca} />
              </div>
              <div className="max-w-64">
                <CardProdusSchelet eticheta={c.card.seIncarca} />
              </div>
            </div>
          </div>
        </Sectiune>

        <Sectiune id="cos" {...s.cos}>
          <div className="space-y-8">
            <div className="grid justify-items-start gap-3">
              <Toast mesaj={toastAdaugat} textInchide={c.toast.inchide} />
              <Toast mesaj={{ ton: "eroare", ...d.toast.eroare }} textInchide={c.toast.inchide} />
              <Toast mesaj={{ ton: "info", ...d.toast.info }} textInchide={c.toast.inchide} />
            </div>
            <DemoToast
              succes={toastAdaugat}
              eroare={{ ton: "eroare", ...d.toast.eroare }}
              etichete={{ succes: d.toast.arataSucces, eroare: d.toast.arataEroare }}
            />
            <DemoSertar
              texte={{
                ...c.sertar,
                moneda: c.moneda,
                cantitate: c.cantitate,
                livrare: { ...c.livrare, moneda: c.moneda },
              }}
              etichete={{ plin: d.cos.deschide, gol: d.cos.gol, incarcare: d.cos.incarcare, eroare: d.cos.eroare }}
              linii={[
                { id: "bidon", nume: d.cos.bidon, detalii: d.cos.bidonDetalii, imagine: mica(fotografii.bidon), cantitate: 2, total: 6800 },
                { id: "pachet", nume: d.cos.pachet, detalii: d.cos.pachetDetalii, imagine: mica(fotografii.bax), cantitate: 1, total: 5400 },
              ]}
              pret={{ bidon: 3400, pachet: 5400 }}
              prag={15000}
            />
          </div>
        </Sectiune>

        <Sectiune id="culori" {...s.culori}>
          <Paleta dict={dict} />
        </Sectiune>
      </main>
    </FurnizorToast>
  );
}
