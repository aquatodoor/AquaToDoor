import type { Metadata } from "next";
import { ComandaActiuni } from "@/componente/panou/ComandaActiuni";
import { AntetPagina, Caseta, Interzis, Negasit } from "@/componente/panou/Pagina";
import { TotaluriComanda } from "@/componente/panou/TotaluriComanda";
import { Eticheta } from "@/componente/ui/Etichete";
import { panou as t } from "@/dictionare/panou";
import { cereUtilizator } from "@/lib/auth/sesiune";
import { citesteComanda } from "@/lib/date/comenzi";
import { are, drept } from "@/lib/roluri";
import { formatData, formatDataOra } from "@/lib/timp";

export const instant = false;
export const metadata: Metadata = { title: t.sectiuni.comenzi };

export default async function PaginaComanda({ params }: PageProps<"/panou/comenzi/[id]">) {
  const utilizator = await cereUtilizator();
  if (!are(utilizator.rol, drept.vanzare)) return <Interzis />;
  const c = await citesteComanda((await params).id);
  if (!c) return <Negasit inapoi="/panou/comenzi" />;

  const adresa = c.adresa;
  const randuri = (perechi: [string, string | null | undefined][]) => (
    <dl className="space-y-3">
      {perechi
        .filter(([, v]) => v)
        .map(([eticheta, v]) => (
          <div key={eticheta} className="min-w-0">
            <dt className="text-sm text-ink-slab">{eticheta}</dt>
            <dd className="wrap-break-word">{v}</dd>
          </div>
        ))}
    </dl>
  );

  return (
    <>
      <AntetPagina titlu={t.comenzi.numar.replace("{n}", String(c.numar))} inapoi="/panou/comenzi" descriere={formatDataOra(c.creatLa)} />
      <div className="mb-5 flex flex-wrap gap-2">
        <Eticheta ton={c.stare === "NOUA" ? "atentie" : c.stare === "LIVRATA" ? "succes" : "neutru"}>{t.comenzi.stari[c.stare]}</Eticheta>
        <Eticheta ton={c.starePlata === "PLATITA" ? "succes" : "neutru"}>{t.comenzi.stariPlata[c.starePlata]}</Eticheta>
        {c.esteTest && <Eticheta ton="atentie">{t.comun.test}</Eticheta>}
      </div>
      <div className="space-y-5">
        <Caseta titlu={t.comun.stare}>
          <ComandaActiuni id={c.id} urmatoare={c.urmatoare} starePlata={c.starePlata} />
        </Caseta>
        <Caseta titlu={t.comenzi.produse}>
          <TotaluriComanda
            linii={c.linii.map((l) => ({ nume: l.nume, cantitate: l.cantitate, pretUnitar: l.pretUnitar, total: l.total, oferta: l.ofertaNume }))}
            subtotal={c.subtotal}
            reducere={c.reducere}
            costLivrare={c.costLivrare}
            garantii={c.garantii}
            total={c.total}
          />
        </Caseta>
        <div className="grid gap-5 md:grid-cols-2">
          <Caseta titlu={t.comenzi.client}>
            {randuri([
              [t.campuri.nume, c.nume],
              [t.client.telefon, c.telefon],
              [t.client.email, c.email],
              [t.comenzi.firma, c.firma ? `${c.firma.denumire}, IDNO ${c.firma.idno}` : null],
              [t.companie.codTva, c.firma?.codTva],
              [t.companie.adresaJuridica, c.firma?.adresaJuridica],
            ])}
          </Caseta>
          <Caseta titlu={t.comenzi.livrare}>
            {randuri([
              [
                t.comenzi.adresa,
                [
                  adresa.localitate,
                  adresa.strada,
                  adresa.bloc && `${t.client.bloc} ${adresa.bloc}`,
                  adresa.scara && `${t.client.scara} ${adresa.scara}`,
                  adresa.etaj && `${t.client.etaj} ${adresa.etaj}`,
                  adresa.apartament && `${t.client.apartament} ${adresa.apartament}`,
                ]
                  .filter(Boolean)
                  .join(", "),
              ],
              [t.client.detalii, adresa.detalii],
              [t.comenzi.zona, c.zonaNume],
              [t.comenzi.data, `${formatData(c.livrareData)}, ${c.livrareInterval}`],
              [t.comenzi.plata, t.comenzi.metode[c.metodaPlata]],
              [t.comenzi.observatii, c.observatii],
            ])}
          </Caseta>
        </div>
        <Caseta titlu={t.comenzi.istoric}>
          <ol className="space-y-3">
            {c.istoric.map((i, index) => (
              <li key={index} className="border-l-4 pl-3">
                <p className="font-bold">{t.comenzi.stari[i.stare]}</p>
                <p className="text-sm text-ink-slab">{[formatDataOra(i.la), i.deCatre].filter(Boolean).join(" · ")}</p>
                {i.nota && <p className="text-sm wrap-break-word">{i.nota}</p>}
              </li>
            ))}
          </ol>
        </Caseta>
      </div>
    </>
  );
}
